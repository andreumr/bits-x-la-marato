"""Gestió del coordinador: moure cites, editar participants, retirar el consentiment, avisos,
disponibilitat per secció i escenaris de la demo (E07–E12) sobre la base de dades de veritat.

Tot el que fa aquest fitxer passa per la BD: cites, participants, franges, alertes, historial i notificacions.
Les propostes de replanificació continuen fent-les el motor (backend.engine.solver) a través de planning.propose.
"""
from __future__ import annotations

import calendar
import copy
from datetime import date, timedelta

from fastapi import APIRouter, Depends, Query
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from backend.db import repo
from backend.db.connection import dumps, transaction

from .. import jobs, planning, services
from ..deps import ApiError, Role, coord_only, get_conn, not_found, require
from . import resources as resources_router

router = APIRouter(dependencies=[Depends(coord_only)])
router_seccions = APIRouter()   # estat de les seccions: també el consulta el responsable de secció
router_xat = APIRouter()        # xat entre coordinació i participant: el veuen tots dos

ACTIVE = ("proposed", "confirmed", "done")
SECTION_LABELS = {"neurologia": "Neurologia", "neuropsicologia": "Neuropsicologia",
                  "infermeria": "Infermeria", "imatge": "Imatge"}
MONTHS = ["gener", "febrer", "març", "abril", "maig", "juny", "juliol", "agost", "setembre", "octubre",
          "novembre", "desembre"]


def _m(hhmm: str) -> int:
    return int(hhmm[:2]) * 60 + int(hhmm[3:5])


def _log(conn, entity_type: str, entity_id: str, before, after, reason: str, participant_id: str | None = None,
         validation: str = "approved", actor: str = "coord") -> dict:
    entry = {"at": services.now(conn), "actor": actor, "role": actor.split(":")[0],
             "entity": {"type": entity_type, "id": entity_id}, "before": before, "after": after,
             "reason": reason, "validation": validation}
    if participant_id:
        entry["participant_id"] = participant_id
    return repo.insert_changelog(conn, entry)


def _month_bounds(month: str) -> tuple[str, str]:
    y, mo = int(month[:4]), int(month[5:7])
    return f"{month}-01", f"{month}-{calendar.monthrange(y, mo)[1]:02d}"


def _month_after(today: str, n: int) -> str:
    y, mo = int(today[:4]), int(today[5:7]) - 1 + n
    return f"{y + mo // 12}-{mo % 12 + 1:02d}"


# ============================================================================ comprovar una agenda abans de desar-la
class CheckIn(BaseModel):
    diff: list[dict]


@router.post("/appointments/check")
def check_appointments(body: CheckIn, conn=Depends(get_conn)):
    """Passa pel validador l'agenda que resultaria d'aplicar `diff` (forma de Proposal.diff) a l'actual, sense
    desar res. Només retorna les infraccions noves. Els `create` poden portar `appointment_id` (un id provisional
    del frontend): les infraccions el fan servir a `appointment_id` i `related`."""
    from .. import planning
    for d in body.diff:
        if d.get("action") not in ("create", "move", "cancel") or (d["action"] != "cancel" and not d.get("after")):
            raise ApiError(400, "invalid_diff", "Cada canvi ha de ser create, move o cancel, amb `after` si no és cancel.")
    found = planning.violations(conn, body.diff) or []
    return {"ok": not found, "violations": found}


# ============================================================================ moure una cita a mà
class MoveIn(BaseModel):
    date: str
    start: str
    end: str
    resource_ids: list[str] | None = None


@router.put("/appointments/{appointment_id}")
def move_appointment(appointment_id: str, body: MoveIn, conn=Depends(get_conn)):
    """El coordinador mou una cita. Mai es bloqueja: si trenca alguna regla, la resposta porta `warnings`."""
    from .. import planning
    a = repo.get_appointment(conn, appointment_id, enrich=False)
    if not a:
        raise not_found("la cita", appointment_id)
    if a["status"] in ("done", "cancelled"):
        raise ApiError(409, "appointment_closed", "Una cita feta o anul·lada no es pot moure.")
    if body.end <= body.start:
        raise ApiError(400, "invalid_slot", "L'hora de fi ha de ser posterior a la d'inici.")
    keys = ("date", "start", "end", "resource_ids")
    before = {k: a[k] for k in keys}
    after = {"date": body.date, "start": body.start, "end": body.end,
             "resource_ids": body.resource_ids or a["resource_ids"]}
    if before != after:
        d = {"action": "move", "participant_id": a["participant_id"], "visit_id": a["visit_id"],
             "activity_id": a["activity_id"], "appointment_id": appointment_id, "before": before, "after": after}
        warnings = planning.violations(conn, [d]) or []
        at = services.now(conn)
        with transaction(conn):
            repo.update_appointment(conn, appointment_id, **after)
            repo.insert_changelog(conn, {
                "at": at, "actor": "coord", "role": "coord", "participant_id": a["participant_id"],
                "entity": {"type": "appointment", "id": appointment_id}, "before": before, "after": after,
                "reason": "Moguda a mà per coordinació", "validation": "approved"})
            if not a["provisional"]:
                repo.insert_notification(conn, {"to": a["participant_id"], "channel": "sms", "at": at,
                                                "text": services._notification_text(conn, [d])})
    else:
        warnings = []
    return {**repo.get_appointment(conn, appointment_id), "warnings": warnings}


# ============================================================================ editar un participant
class AvailIn(BaseModel):
    weekday: int
    start: str
    end: str


class ParticipantEdit(BaseModel):
    d0_preferred: str | None = None
    d0_min: str | None = None
    d0_max: str | None = None
    max_active_min_day: int | None = None
    needs_companion_nps: bool | None = None
    attributes: dict | None = None
    preference: str | None = None
    availability: list[AvailIn] | None = None


def _outside_availability(conn, pid: str) -> list[dict]:
    """Cites futures del participant que el validador marca fora de la seva disponibilitat (R09)."""
    from backend.db.state import load_state
    from backend.engine.validator import validate
    t = repo.today(conn)
    ids = {v["appointment_id"] for v in validate(load_state(conn))
           if v["code"] == "participant_unavailable" and v.get("participant_id") == pid}
    return [a for a in repo.list_appointments(conn, participant_id=pid)
            if a["id"] in ids and a["date"] >= t and a["status"] in ("proposed", "confirmed")]


@router.put("/participants/{participant_id}")
def edit_participant(participant_id: str, body: ParticipantEdit, conn=Depends(get_conn)):
    p = repo.get_participant_record(conn, participant_id)
    if not p:
        raise not_found("el participant", participant_id)
    new = body.model_dump(exclude_unset=True)
    lo, hi, pref = (new.get("d0_min", p["d0_min"]), new.get("d0_max", p["d0_max"]),
                    new.get("d0_preferred", p["d0_preferred"]))
    if lo and hi and (lo > hi or (pref and not lo <= pref <= hi)):
        raise ApiError(400, "invalid_d0_range", "El D0 preferit ha d'estar dins del rang.")
    avail = new.get("availability")
    if avail is not None and (not avail or any(a["start"] >= a["end"] for a in avail)):
        raise ApiError(400, "invalid_availability", "Cal algun dia i una hora de fi posterior a la d'inici.")

    before, after = {}, {}
    with transaction(conn):
        cols = {"d0_preferred": "d0_preferred", "d0_min": "d0_min", "d0_max": "d0_max",
                "max_active_min_day": "max_active_min_day", "preference": "preference"}
        for k, col in cols.items():
            if k in new and new[k] != p[k]:
                before[k], after[k] = p[k], new[k]
                conn.execute(f"UPDATE participants SET {col} = ? WHERE id = ?", (new[k], participant_id))
        if "needs_companion_nps" in new and bool(new["needs_companion_nps"]) != p["needs_companion_nps"]:
            before["needs_companion_nps"], after["needs_companion_nps"] = p["needs_companion_nps"], new["needs_companion_nps"]
            conn.execute("UPDATE participants SET needs_companion_nps = ? WHERE id = ?",
                         (int(new["needs_companion_nps"]), participant_id))
        if new.get("attributes") is not None:
            merged = {**p["attributes"], **new["attributes"]}
            if merged != p["attributes"]:
                before["attributes"], after["attributes"] = p["attributes"], merged
                conn.execute("UPDATE participants SET attributes_json = ? WHERE id = ?",
                             (dumps(merged), participant_id))
        if avail is not None and sorted(map(tuple, ([a["weekday"], a["start"], a["end"]] for a in avail))) != \
                sorted(map(tuple, ([a["weekday"], a["start"], a["end"]] for a in p["availability"]))):
            before["availability"], after["availability"] = p["availability"], avail
            repo.replace_availability(conn, participant_id, avail)
        if after:
            _log(conn, "participant", participant_id, before, after, "Dades del participant editades",
                 participant_id=participant_id)
    rec = repo.get_participant_record(conn, participant_id)
    return {"participant": rec, "changed": sorted(after),
            "affected_appointments": _outside_availability(conn, participant_id)
            if "availability" in after else []}


# ============================================================================ retirar el consentiment (E02)
class WithdrawIn(BaseModel):
    reason: str = "Retirada del consentiment"


@router.post("/participants/{participant_id}/withdraw")
def withdraw(participant_id: str, body: WithdrawIn = WithdrawIn(), conn=Depends(get_conn)):
    """El participant retira el consentiment: es deixa de planificar i s'alliberen les cites futures."""
    p = repo.get_participant_record(conn, participant_id)
    if not p:
        raise not_found("el participant", participant_id)
    if p["status"] == "withdrawn":
        raise ApiError(409, "already_withdrawn", f"{participant_id} ja ha retirat el consentiment.")
    t = repo.today(conn)
    released = [a for a in repo.list_appointments(conn, participant_id=participant_id)
                if a["date"] >= t and a["status"] in ("proposed", "confirmed")]
    at = services.now(conn)
    with transaction(conn):
        for a in released:
            repo.update_appointment(conn, a["id"], status="cancelled")
            repo.insert_changelog(conn, {
                "at": at, "actor": "coord", "role": "coord", "participant_id": participant_id,
                "entity": {"type": "appointment", "id": a["id"]}, "before": {"status": a["status"]},
                "after": {"status": "cancelled"}, "reason": body.reason, "validation": "approved"})
        repo.update_participant(conn, participant_id, status="withdrawn")
        _log(conn, "participant", participant_id, {"status": p["status"]}, {"status": "withdrawn"}, body.reason,
             participant_id=participant_id)
        mine = {r["id"] for r in repo.list_requests(conn, "pending", participant_id)}
        for r in repo.list_requests(conn, "pending", participant_id):
            repo.update_request(conn, {**r, "status": "rejected"})
        # Propostes pendents de les seves sol·licituds o que només eren per a ell (una planificació només seva…):
        # ja no tenen sentit; es tanquen amb el seu avís. Les que també toquen altres participants les decideix
        # coordinació (si cal, en validar-ne una altra es tanquen soles per obsoletes).
        for item in repo.list_proposals(conn, "pending"):
            prop = repo.get_proposal(conn, item["id"])
            if not prop:
                continue
            of_request = prop["reason"]["type"] == "request" and prop["reason"].get("id") in mine
            if of_request or ((who := services.people(prop)) and who <= {participant_id}):
                services.retire(conn, prop, f"{participant_id} ha retirat el consentiment", at)
        for al in repo.list_alerts(conn, "open"):
            if al.get("kind") == "consent_withdrawal" and participant_id in al.get("participant_ids", []):
                repo.update_alert(conn, {**al, "status": "resolved"})
        repo.insert_notification(conn, {"to": participant_id, "channel": "chat", "from": "coord", "at": at,
                                        "text": "Hem registrat la retirada del teu consentiment. Gràcies per haver participat en l'assaig."})
    return {"participant": repo.get_participant_record(conn, participant_id),
            "released_appointments": [a["id"] for a in released], "released": released}


# ============================================================================ avisos
class AlertIn(BaseModel):
    type: str = "operational"
    priority: int = 3
    title: str
    cause: str = ""
    resource_ids: list[str] = []
    participant_ids: list[str] = []
    href: str | None = None
    accio: str | None = None
    afectada: str | None = None
    kind: str | None = None


@router.post("/alerts", status_code=201)
def create_alert(body: AlertIn, conn=Depends(get_conn)):
    with transaction(conn):
        alert = repo.insert_alert(conn, {**body.model_dump(exclude_none=True), "proposal_id": None,
                                         "created_at": services.now(conn), "status": "open"})
    return alert


def _alert(conn, alert_id: str) -> dict:
    a = next((x for x in repo.list_alerts(conn) if x["id"] == alert_id), None)
    if not a:
        raise not_found("l'avís", alert_id)
    return a


@router.post("/alerts/{alert_id}/resolve")
def resolve_alert(alert_id: str, conn=Depends(get_conn)):
    a = _alert(conn, alert_id)
    with transaction(conn):
        repo.update_alert(conn, {**a, "status": "resolved"})
    return {**a, "status": "resolved"}


@router.post("/alerts/{alert_id}/authorize-capacity")
def authorize_capacity(alert_id: str, conn=Depends(get_conn)):
    """Alerta preventiva: obre franges addicionals als recursos afectats el mes indicat (cap al calendari)."""
    a = _alert(conn, alert_id)
    month = (a.get("afectada") or "")[:7]
    rids = a.get("resource_ids") or []
    if not month or not rids:
        raise ApiError(409, "no_capacity_target", "L'avís no indica recursos ni mes.")
    first, last = _month_bounds(month)
    closed = {c["date"] for c in repo.closures(conn)}
    opened = []
    with transaction(conn):
        d = date.fromisoformat(first)
        while d.isoformat() <= last and len(opened) < 4:
            iso = d.isoformat()
            if d.isoweekday() <= 5 and iso not in closed and iso > repo.today(conn) and all(
                    not [s for s in repo.calendar_slots(conn, iso, iso, [r]) if s["status"] == "FREE"] for r in rids):
                for r in rids:
                    keep = repo.calendar_slots(conn, iso, iso, [r])
                    repo.replace_slots(conn, r, iso, keep + [
                        {"resource_id": r, "date": iso, "start": "08:00", "end": "14:00", "status": "FREE",
                         "reference": "CAPACITAT_ADDICIONAL"}])
                opened.append(iso)
            d += timedelta(days=1)
        if not opened:
            raise ApiError(409, "no_free_day", "No hi ha dies lliures on obrir capacitat addicional.")
        _log(conn, "resource", rids[0], None, {"extra_days": opened, "resources": rids},
             f"Capacitat addicional autoritzada ({month})")
        a = {**a, "authorized": True, "opened_days": opened}
        repo.update_alert(conn, a)
    return {"alert": a, "opened_days": opened}


# ============================================================================ disponibilitat per secció (E08)
def _sections(conn) -> list[str]:
    return sorted({r["section"] for r in repo.resources(conn) if r["section"]})


def _section_status(conn) -> list[dict]:
    t = repo.today(conn)
    months = [_month_after(t, 1), _month_after(t, 2)]
    out = []
    for sec in _sections(conn):
        rids = [r["id"] for r in repo.resources(conn, sec)]
        pending = []
        for mo in months:
            lo, hi = _month_bounds(mo)
            if not any(s["status"] == "FREE" for s in repo.calendar_slots(conn, lo, hi, rids)):
                pending.append(mo)
        log = repo.list_changelog(conn, entity_type="section", entity_id=sec)
        last = lambda kind: next((e["at"] for e in log if e["after"].get("kind") == kind), None)  # noqa: E731
        out.append({"section": sec, "label": SECTION_LABELS.get(sec, sec.capitalize()), "pending_months": pending,
                    "reminder_at": last("reminder"), "escalated_at": last("escalate")})
    return out


@router_seccions.get("/sections/appointments")
def sections_appointments(date_from: str = Query(alias="from"), to: str = Query(),
                          role: Role = Depends(require("coord", "section")), conn=Depends(get_conn)):
    """Cites planificades als recursos de la secció (el responsable les veu sobre el calendari; no les pot moure)."""
    rids = {r["id"] for r in repo.resources(conn, role.id if role.kind == "section" else None)}
    items = []
    for a in repo.list_appointments(conn, date_from, to):
        if a["status"] != "cancelled" and rids & set(a["resource_ids"]):
            rec = repo.get_participant_record(conn, a["participant_id"])
            items.append({**a, "study_id": rec["study_id"] if rec else None})
    return {"items": items}


@router_seccions.get("/sections/status")
def sections_status(role: Role = Depends(require("coord", "section")), conn=Depends(get_conn)):
    items = _section_status(conn)
    if role.kind == "section":
        items = [s for s in items if s["section"] == role.id]
    return {"items": items}


# ------------------------------------------------------------------ xat coordinació ↔ participant
def _xat(conn, pid: str) -> list[dict]:
    """Tot el que s'han dit: missatges, sol·licituds de cita i avisos automàtics, en ordre."""
    items = []
    for r in repo.list_requests(conn, participant_id=pid):
        if r.get("origin") == "professional":
            continue  # la demana el professional (activitat no realitzada), no el participant
        a = repo.get_appointment(conn, r["appointment_id"]) if r.get("appointment_id") else None
        items.append({"id": r["id"], "at": r["created_at"], "from": "participant", "kind": "message" if r["type"] == "question" else "request",
                      "type": r["type"], "text": r.get("message") or "", "status": r["status"], "proposal_id": r.get("proposal_id"),
                      "appointment": {"id": a["id"], "activity_name": a["activity_name"], "date": a["date"], "start": a["start"]} if a else None, "o": 0})
    for n in repo.list_notifications(conn, pid):
        chat = n.get("channel") == "chat"
        items.append({"id": n["id"], "at": n["at"], "from": "coord" if chat else "system", "kind": "message" if chat else "notification",
                      "text": n["text"], "o": 1})
    return sorted(items, key=lambda x: (x["at"], x["o"], x["id"]))


@router_xat.get("/participants/{participant_id}/messages")
def get_messages(participant_id: str, role: Role = Depends(require("coord", "participant")), conn=Depends(get_conn)):
    if role.kind == "participant" and role.id != participant_id:
        raise ApiError(403, "forbidden", "Només pots veure els teus missatges.")
    if not repo.get_participant_record(conn, participant_id):
        raise not_found("el participant", participant_id)
    return {"items": _xat(conn, participant_id)}


# ------------------------------------------------------------------ E02: el participant sol·licita retirar el consentiment
# No es retira res fins que coordinació ho valida (POST /participants/{id}/withdraw): és una decisió irreversible.
def _retirada_pendent(conn, pid: str) -> bool:
    return any(a.get("kind") == "consent_withdrawal" and pid in a.get("participant_ids", []) for a in repo.list_alerts(conn, "open"))


@router_xat.get("/participants/{participant_id}/withdrawal")
def withdrawal_state(participant_id: str, role: Role = Depends(require("coord", "participant")), conn=Depends(get_conn)):
    if role.kind == "participant" and role.id != participant_id:
        raise ApiError(403, "forbidden", "Només pots veure el teu consentiment.")
    p = repo.get_participant_record(conn, participant_id)
    if not p:
        raise not_found("el participant", participant_id)
    return {"state": "withdrawn" if p["status"] == "withdrawn" else "pending" if _retirada_pendent(conn, participant_id) else "none"}


@router_xat.post("/participants/{participant_id}/withdrawal-request", status_code=201)
def request_withdrawal(participant_id: str, role: Role = Depends(require("participant")), conn=Depends(get_conn)):
    if role.id != participant_id:
        raise ApiError(403, "forbidden", "Només pots sol·licitar la retirada del teu consentiment.")
    p = repo.get_participant_record(conn, participant_id)
    if not p:
        raise not_found("el participant", participant_id)
    if p["status"] == "withdrawn":
        raise ApiError(409, "already_withdrawn", "Ja has retirat el consentiment.")
    if _retirada_pendent(conn, participant_id):
        raise ApiError(409, "already_requested", "Ja has sol·licitat la retirada: l'equip ho està revisant.")
    at = services.now(conn)
    n = len([a for a in repo.list_appointments(conn, repo.today(conn), participant_id=participant_id) if a["status"] in ("proposed", "confirmed")])
    with transaction(conn):
        alert = repo.insert_alert(conn, {
            "type": "conflict", "priority": 2, "kind": "consent_withdrawal",
            "title": f"{participant_id} sol·licita retirar el consentiment",
            "cause": f"És una decisió irreversible: si ho valides, es cancel·len les seves {n} cites futures i deixa de ser planificable.",
            "resource_ids": [], "participant_ids": [participant_id], "proposal_id": None, "created_at": at, "status": "open",
            "href": f"ruta.html?id={participant_id}&retirada=1", "accio": "Revisar i retirar"})
        repo.insert_changelog(conn, {
            "at": at, "actor": participant_id, "role": "participant", "participant_id": participant_id,
            "entity": {"type": "participant", "id": participant_id}, "before": None, "after": {"consent": "withdrawal_requested"},
            "reason": "Sol·licitud de retirada del consentiment", "validation": "pending"})
        repo.insert_notification(conn, {"to": "coord", "channel": "app", "at": at,
                                        "text": f"{participant_id} sol·licita retirar el consentiment. Cal validar-ho a Avisos."})
    return alert


# ------------------------------------------------------------------ alternatives a demanda
# Les sol·licituds (d'un participant o d'un responsable de secció) arriben a coordinació a l'instant, sense motor.
# El motor només treballa quan coordinació les obre i demana veure les alternatives.
def _ja_calculada(p: dict) -> JSONResponse:
    return JSONResponse(status_code=200, content={"id": "-", "kind": "proposal", "label": "", "status": "done", "proposal": p})


def _executa(kind: str, reason: dict, work, run_async: bool, conn):
    if not run_async:
        return work(conn)
    return JSONResponse(status_code=202, content=jobs.start(kind, reason["text"], work).snapshot())


@router_xat.post("/requests/{request_id}/propose")
def propose_request(request_id: str, run_async: bool = Query(False, alias="async"),
                    role: Role = Depends(require("coord")), conn=Depends(get_conn)):
    """Calcula les alternatives d'una sol·licitud de canvi o anul·lació d'un participant."""
    r = repo.get_request(conn, request_id)
    if not r:
        raise not_found("la sol·licitud", request_id)
    if r.get("proposal_id") and (p := repo.get_proposal(conn, r["proposal_id"])) and p["status"] == "pending":
        if p["feasible"]:
            return _ja_calculada(p)
        # Inviable: potser coordinació ha canviat alguna cosa (D0, disponibilitat, franges). Es torna a calcular i
        # l'anterior es tanca sense tocar la sol·licitud, que segueix pendent.
        with transaction(conn):
            services.retire(conn, p, "Es torna a calcular la sol·licitud", services.now(conn))
    if r["status"] != "pending" or r["type"] not in ("change", "cancel"):
        raise ApiError(409, "request_closed", "Aquesta sol·licitud ja no té res per calcular.")
    appt = repo.get_appointment(conn, r.get("appointment_id") or "")
    if not appt or appt["status"] == "cancelled":
        raise ApiError(409, "appointment_cancelled", "La cita d'aquesta sol·licitud ja no existeix.")
    verb = "canviar" if r["type"] == "change" else "anul·lar"
    reason = {"type": "request", "id": r["id"],
              "text": f"{r['participant_id']} demana {verb} la cita de {appt['activity_name']} del {services.human_date(appt['date'])}"}

    def work(c, progress=None):
        core = planning.propose(c, reason, scenario_key=f"request_{appt['id']}", request={"appointment_id": appt["id"]}, progress=progress)
        with transaction(c):
            proposal = services.create_proposal(c, reason, core)
            repo.update_request(c, {**repo.get_request(c, request_id), "proposal_id": proposal["id"]})
            return proposal

    return _executa("request", reason, work, run_async, conn)


@router_xat.post("/alerts/{alert_id}/propose")
def propose_alert(alert_id: str, run_async: bool = Query(False, alias="async"),
                  role: Role = Depends(require("coord")), conn=Depends(get_conn)):
    """Calcula les alternatives d'una sol·licitud de canvi de franges d'un responsable de secció."""
    a = repo.list_alerts(conn)
    a = next((x for x in a if x["id"] == alert_id), None)
    if not a:
        raise not_found("l'avís", alert_id)
    if a.get("proposal_id") and (p := repo.get_proposal(conn, a["proposal_id"])) and p["status"] == "pending":
        return _ja_calculada(p)
    if a.get("kind") not in ("slot_request", "incident_request") or a["status"] != "open":
        raise ApiError(409, "alert_closed", "Aquest avís ja no té res per calcular.")
    if a["kind"] == "incident_request":
        inc = repo.get_incident(conn, a["incident_id"])
        if not inc:
            raise not_found("la incidència", a["incident_id"])
        reason = {"type": "incident", "id": inc["id"], "text": inc.get("description") or inc["type"]}

        def work_inc(c, progress=None):
            core = planning.propose(c, reason, scenario_key=inc.get("scenario"), incident=inc, progress=progress)
            with transaction(c):
                proposal = services.create_proposal(c, reason, core)
                repo.update_incident(c, {**repo.get_incident(c, inc["id"]), "proposal_id": proposal["id"]})
                repo.update_alert(c, {**a, "status": "resolved", "proposal_id": proposal["id"]})
                return proposal

        return _executa("incident", reason, work_inc, run_async, conn)
    change, reason = a["slot_change"], a["reason"]

    def work(c, progress=None):
        core = planning.propose(c, reason, scenario_key=f"slots_{change['resource_id']}_{change['date']}", slot_change=change, progress=progress)
        with transaction(c):
            proposal = services.create_proposal(c, reason, core, extra={"slot_change": change})
            repo.update_alert(c, {**a, "status": "resolved", "proposal_id": proposal["id"]})
            return proposal

    return _executa("slots", reason, work, run_async, conn)


class MissatgeIn(BaseModel):
    text: str


@router_xat.post("/participants/{participant_id}/messages", status_code=201)
def reply_message(participant_id: str, body: MissatgeIn, role: Role = Depends(require("coord")), conn=Depends(get_conn)):
    """Coordinació respon al participant; els seus missatges pendents queden contestats."""
    text = body.text.strip()
    if not text:
        raise ApiError(400, "empty_message", "Escriu un missatge.")
    if not repo.get_participant_record(conn, participant_id):
        raise not_found("el participant", participant_id)
    at = services.now(conn)
    with transaction(conn):
        n = repo.insert_notification(conn, {"to": participant_id, "channel": "chat", "at": at, "text": text, "from": "coord"})
        for r in repo.list_requests(conn, status="pending", participant_id=participant_id):
            if r["type"] == "question":
                repo.update_request(conn, {**r, "status": "resolved"})
    return n


class PublishedIn(BaseModel):
    month: str   # YYYY-MM


@router_seccions.post("/sections/{section}/published")
def section_published(section: str, body: PublishedIn, role: Role = Depends(require("section")), conn=Depends(get_conn)):
    """El responsable ha publicat les franges d'un mes: coordinació ho veu a Avisos (un sol avís, informatiu)."""
    if role.id != section:
        raise ApiError(403, "forbidden", "Només pots avisar de la teva secció.")
    at = services.now(conn)
    mes = MONTHS[int(body.month[5:7]) - 1]
    title = f"{SECTION_LABELS.get(section, section.capitalize())} ha publicat la disponibilitat de {mes}"
    with transaction(conn):
        alert = repo.insert_alert(conn, {"type": "info", "priority": 4, "kind": "slot_change", "section": section, "title": title,
                                         "cause": "Ja es pot planificar en aquest mes.", "resource_ids": [], "participant_ids": [],
                                         "proposal_id": None, "created_at": at, "status": "open", "afectada": f"{body.month}-01",
                                         "mes_sencer": True, "href": "agenda.html", "accio": "Veure a Recursos"})
        repo.insert_notification(conn, {"to": "coord", "channel": "app", "at": at, "text": title})
    return alert


class NotifyIn(BaseModel):
    kind: str   # reminder | escalate


@router.post("/sections/{section}/notify")
def notify_section(section: str, body: NotifyIn, conn=Depends(get_conn)):
    st = next((s for s in _section_status(conn) if s["section"] == section), None)
    if not st:
        raise not_found("la secció", section)
    if body.kind not in ("reminder", "escalate"):
        raise ApiError(400, "invalid_kind", "kind ha de ser reminder o escalate.")
    mesos = ", ".join(MONTHS[int(m[5:7]) - 1] for m in st["pending_months"]) or "el mes següent"
    at = services.now(conn)
    with transaction(conn):
        if body.kind == "reminder":
            repo.insert_notification(conn, {"to": f"section:{section}", "channel": "email", "at": at,
                                            "text": f"AssaigHub: falta publicar la disponibilitat de {st['label']} ({mesos})."})
        else:
            repo.insert_notification(conn, {"to": "direccio", "channel": "email", "at": at,
                                            "text": f"AssaigHub: {st['label']} no ha publicat la disponibilitat ({mesos}) malgrat el recordatori."})
        _log(conn, "section", section, None, {"kind": body.kind, "months": st["pending_months"]},
             "Recordatori enviat" if body.kind == "reminder" else "Escalat a direcció", validation="not_required")
    return next(s for s in _section_status(conn) if s["section"] == section)


# ============================================================================ escenaris de la demo (E07–E12)
def _upcoming(conn, pred) -> dict | None:
    t = repo.today(conn)
    return next((a for a in repo.list_appointments(conn, t)
                 if a["status"] in ("proposed", "confirmed") and not a["provisional"] and pred(a)), None)


def _forecast(conn, group: str, month: str) -> dict:
    """Demanda (cites reservades + les que encara cal col·locar) contra les hores lliures del mes."""
    lo, hi = _month_bounds(month)
    rids = [r["id"] for g in (group, "SALA_" + group) for r in repo.resources(conn) if r["group_id"] == g]
    cap = sum(_m(s["end"]) - _m(s["start"]) for s in repo.calendar_slots(conn, lo, hi, rids[:1]) if s["status"] == "FREE")
    booked = sum(_m(a["end"]) - _m(a["start"]) for a in repo.list_appointments(conn, lo, hi)
                 if rids[0] in a["resource_ids"] and not a["provisional"])
    pending = 0
    for sid in repo.study_ids(conn):
        proto = repo.get_protocol(conn, sid)
        if not proto:
            continue
        acts = {x["id"]: x for x in proto["activities"] if group in x.get("resource_groups", [])}
        first_visits = [v["id"] for v in sorted(proto["visits"], key=lambda v: v.get("order", 0))[:2]]
        for p in repo.participant_records(conn, sid):
            if p["status"] in ("withdrawn", "not_eligible", "finished") or not p["d0_preferred"]:
                continue
            tau = bool(p["attributes"].get("accepta_tau") and p["attributes"].get("elegible_tau"))
            mine = sum(acts[x["activity"]]["duration_min"] for x in proto["soa"]
                       if x["visit"] in first_visits and x["activity"] in acts and (x["mode"] == "X" or tau))
            planned = any(rids[0] in a["resource_ids"] and not a["provisional"]
                          for a in repo.list_appointments(conn, participant_id=p["id"]))
            if p["d0_preferred"][:7] == month and not planned:
                pending += mine
    return {"capacity_min": cap, "booked_min": booked, "pending_min": pending, "resource_ids": rids}


@router.post("/demo/scenarios/{scenario}")
def demo_scenario(scenario: str, conn=Depends(get_conn)):
    t = repo.today(conn)
    if scenario == "E07":
        # Una secció tanca una franja on hi ha una cita: el motor proposa com replanificar
        appt = _upcoming(conn, lambda a: any(r.startswith("NPS") for r in a["resource_ids"]))
        if not appt:
            raise ApiError(409, "no_target",
                           "Cap participant té cites de Neuropsicologia. Planifica primer algun participant.")
        rid = next(r for r in appt["resource_ids"] if r.startswith("NPS"))
        res = next(r for r in repo.resources(conn) if r["id"] == rid)
        out = resources_router.edit_slots(rid, resources_router.SlotsIn(
            date=appt["date"], slots=[resources_router.SlotIn(start="08:00", end="15:00", status="BUSY")]),
            dry_run=False, role=Role("section", res["section"]), conn=conn)
        return {"scenario": scenario, "appointment": appt["id"], "participant_id": appt["participant_id"],
                "date": appt["date"], **out}

    if scenario == "E08":
        sec = "neuropsicologia"
        mo = _month_after(t, 2)
        lo, hi = _month_bounds(mo)
        rids = [r["id"] for r in repo.resources(conn, sec)]
        with transaction(conn):
            # la secció només ha carregat la disponibilitat fins a final del mes anterior
            conn.execute(f"DELETE FROM calendar_slots WHERE date >= '{lo}' AND resource_id IN ({','.join('?' * len(rids))})", rids)
            _log(conn, "section", sec, None, {"kind": "unpublished", "months": [mo]},
                 f"Disponibilitat de {MONTHS[int(mo[5:7]) - 1]} sense publicar", validation="not_required")
            alert = repo.insert_alert(conn, {
                "type": "info", "priority": 4, "title": f"Neuropsicologia: disponibilitat de {MONTHS[int(mo[5:7]) - 1]} sense actualitzar",
                "cause": "La secció encara no ha publicat les franges del mes. Pots enviar-li un recordatori.",
                "resource_ids": rids[:1], "participant_ids": [], "proposal_id": None, "created_at": services.now(conn),
                "status": "open", "afectada": f"{mo}-01", "mes_sencer": True,
                "kind": "calendar_outdated", "section": sec, "loaded_until": _month_bounds(_month_after(t, 1))[1], "needed_until": hi})
        return {"scenario": scenario, "alert": alert}

    if scenario == "E09":
        # Inclusió addicional: entren 12 participants nous i el pronòstic de PET ja no hi cap
        mo = _month_after(t, 1)
        if any(p["attributes"].get("inclusio_addicional") for p in repo.participant_records(conn)):
            raise ApiError(409, "already_added", "Ja s'ha afegit la inclusió addicional. Reinicia la demo per tornar-hi.")
        study = next(s for s in repo.study_ids(conn) if repo.get_protocol(conn, s) and s != EXTERNAL_ID)
        top = max((int(p["id"][1:]) for p in repo.participant_records(conn) if p["id"][1:].isdigit() and p["id"][0] == "P"), default=0)
        with transaction(conn):
            for n in range(12):
                pid = f"P{top + n + 1:03d}"
                d0 = f"{mo}-{15 + n:02d}"
                repo.insert_participant(conn, {
                    "id": pid, "study_id": study, "status": "screening", "d0_preferred": d0,
                    "d0_min": f"{mo}-12", "d0_max": f"{mo}-28", "max_active_min_day": 240,
                    "attributes": {"accepta_tau": True, "elegible_tau": True, "inclusio_addicional": True},
                    "preference": None, "availability": [{"weekday": w, "start": "08:00", "end": "15:00"} for w in range(1, 6)]})
                _log(conn, "participant", pid, None, {"status": "screening"}, "Alta de participant (inclusió addicional)",
                     participant_id=pid)
        f = _forecast(conn, "PET", mo)
        demand = f["booked_min"] + f["pending_min"]
        if demand <= f["capacity_min"]:
            return {"scenario": scenario, "alert": None, "forecast": f,
                    "message": f"Prevista {demand / 60:.0f} h de PET i hi ha {f['capacity_min'] / 60:.0f} h lliures."}
        with transaction(conn):
            alert = repo.insert_alert(conn, {
                "type": "preventive", "priority": 5,
                "title": f"La demanda de PET supera la capacitat de {MONTHS[int(mo[5:7]) - 1]}",
                "cause": f"Es preveuen {demand / 60:.0f} h de PET i hi ha {f['capacity_min'] / 60:.0f} h lliures "
                         f"(12 participants més a la selecció).",
                "resource_ids": f["resource_ids"], "participant_ids": [], "proposal_id": None,
                "created_at": services.now(conn), "status": "open", "afectada": f"{mo}-01", "mes_sencer": True})
        return {"scenario": scenario, "alert": alert, "forecast": f}

    if scenario == "E11":
        return {"scenario": scenario, **_create_external_study(conn)}

    if scenario == "E12":
        pid = "P001"
        if not repo.get_participant_record(conn, pid):
            raise not_found("el participant", pid)
        at = services.now(conn)
        with transaction(conn):
            alert = repo.insert_alert(conn, {
                "type": "operational", "priority": 5, "kind": "adverse_event",
                "title": f"{pid}: esdeveniment advers pendent de revisió",
                "cause": "Hi ha un esdeveniment advers actiu en una visita completada. Cal que el professional el revisi.",
                "resource_ids": [], "participant_ids": [pid], "proposal_id": None, "created_at": at,
                "status": "open", "href": f"ruta.html?id={pid}", "accio": "Obrir la fitxa"})
            _log(conn, "participant", pid, None, {"adverse_event": "pending_review"},
                 "Esdeveniment advers pendent de revisió", participant_id=pid, validation="pending")
        return {"scenario": scenario, "alert": alert}

    raise not_found("l'escenari", scenario)


# ------------------------------------------------------------------ E01–E06: imprevistos com a avís a coordinació
# Cada escenari fa a la BD el que passaria de veritat (un responsable bloqueja franges, un participant anul·la, canvia
# un resultat…) i arriba a Avisos a l'instant, amb les cites afectades. El motor només calcula quan coordinació
# obre l'avís i demana veure alternatives (POST /alerts/{id}/propose).
def _dies_ca(avail: list[dict]) -> str:
    noms = {1: "dilluns", 2: "dimarts", 3: "dimecres", 4: "dijous", 5: "divendres"}
    return " i ".join(noms[d] for d in sorted({a["weekday"] for a in avail}))


@router.post("/demo/incidents/{scenario}")
def demo_incident(scenario: str, conn=Depends(get_conn)):
    from backend.engine import incidents as inc_engine
    sc = next((x for x in repo.incident_scenarios(conn) if x["id"] == scenario), None)
    if not sc:
        raise not_found("l'escenari", scenario)
    if repo.get_incident(conn, scenario):
        raise ApiError(409, "already_simulated", "Aquest escenari ja s'ha simulat. Reinicia la demo per tornar-lo a llançar.")
    t, at = repo.today(conn), services.now(conn)
    period = (sc.get("period") or "").split("/")
    data = {"type": sc["type"], "target_id": sc["target_id"], "date_from": period[0] or None, "date_to": period[-1] or None,
            "start": sc["start"], "end": sc["end"], "reference": sc.get("reference"), "description": sc["description"]}
    upcoming = [a for a in repo.list_appointments(conn, t) if a["status"] in ("proposed", "confirmed") and not a["provisional"]]
    sense = ApiError(409, "no_effect", "Aquest escenari no afecta cap cita planificada. Planifica primer els participants des de Planificar.")

    # E02: el participant anul·la una cita → sol·licitud a coordinació (com des del mòbil)
    if sc["type"] == "CANCEL_APPOINTMENT":
        pid = sc["target_id"]
        appt = repo.get_appointment(conn, sc.get("reference") or "")
        if not appt or appt["status"] not in ("proposed", "confirmed") or appt["participant_id"] != pid:
            appt = next((a for a in upcoming if a["participant_id"] == pid), None)
        if not appt:
            raise ApiError(409, "no_target", f"{pid} no té cap cita pendent. Planifica'l primer des de Planificar.")
        with transaction(conn):
            req = repo.insert_request(conn, {
                "participant_id": pid, "type": "cancel", "appointment_id": appt["id"], "status": "pending", "created_at": at,
                "message": "Cancel·lo el consentiment: no vull continuar amb aquesta visita.", "proposal_id": None})
            repo.insert_changelog(conn, {
                "at": at, "actor": pid, "role": "participant", "participant_id": pid,
                "entity": {"type": "request", "id": req["id"]}, "before": None,
                "after": {"type": "cancel", "appointment_id": appt["id"]}, "reason": req["message"], "validation": "pending"})
            repo.insert_notification(conn, {"to": "coord", "channel": "email", "at": at,
                                            "text": f"Nova sol·licitud de {pid} (cancel): {req['message']}"})
        return {"scenario": scenario, "request": req}

    ids, section = set(), None
    if sc["type"] in ("BLOCK_RESOURCE", "BLOCK_GROUP"):
        res = repo.resources(conn)
        ids = {r["id"] for r in res if (r["group_id"] == sc["target_id"] if sc["type"] == "BLOCK_GROUP" else r["id"] == sc["target_id"])}
        first = next((r for r in res if r["id"] in ids), None)
        section = first["section"] if first else None
        d0, d1 = data["date_from"], data["date_to"] or data["date_from"]
        lo, hi = _m(data["start"] or "00:00"), _m(data["end"] or "23:59")
        hit = [a for a in upcoming if d0 <= a["date"] <= d1 and ids & set(a["resource_ids"]) and _m(a["start"]) < hi and lo < _m(a["end"])]
        nom = (first["name"] if first and sc["type"] == "BLOCK_RESOURCE" else f"els recursos de {sc['target_id']}")
        quan = services.human_date(d0) if d0 == d1 else f"del {services.human_date(d0)} al {services.human_date(d1)}"
        titol = f"{SECTION_LABELS.get(section, 'Una secció')} ha marcat {nom} com a no disponible {quan}"
        causa = f"Motiu: {data['description']}."
    elif sc["type"] == "RESULT_DELAY":
        pid = sc["target_id"]
        mine = [a for a in upcoming if a["participant_id"] == pid]
        hit = [a for a in mine if a["activity_id"] != sc.get("reference")]
        d0 = min((a["date"] for a in hit), default=None)
        titol = f"Canvi de protocol: el resultat de {sc.get('reference')} de {pid} tarda 3 dies més"
        causa = f"{data['description']}. Les cites que depenen d'aquest resultat s'han de revisar."
    elif sc["type"] == "LIMIT_AVAILABILITY":
        pid = sc["target_id"]
        avail = inc_engine.parse_availability(data["description"])
        data["availability"] = avail
        def dins(a):
            wd = date.fromisoformat(a["date"]).isoweekday()
            return any(w["weekday"] == wd and w["start"] <= a["start"] and a["end"] <= w["end"] for w in avail)
        hit = [a for a in upcoming if a["participant_id"] == pid and not dins(a)]
        d0 = min((a["date"] for a in hit), default=None)
        titol = f"{pid} només pot venir {_dies_ca(avail)} al matí"
        causa = "El participant ha canviat la seva disponibilitat. Les cites que no hi encaixen s'han de moure."
    else:
        raise not_found("l'escenari", scenario)
    if not hit:
        raise sense
    pids = sorted({a["participant_id"] for a in hit})
    llista = ", ".join(pids[:5]) + (f" i {len(pids) - 5} més" if len(pids) > 5 else "")
    causa += f" Afecta {len(hit)} {'cita' if len(hit) == 1 else 'cites'} de {len(pids)} {'participant' if len(pids) == 1 else 'participants'} ({llista})."
    inc = {**data, "id": sc["id"], "status": "pending_validation", "proposal_id": None, "scenario": sc["id"], "created_at": at}
    with transaction(conn):
        repo.insert_incident(conn, inc)
        alert = repo.insert_alert(conn, {
            "type": "conflict", "priority": 2, "kind": "incident_request", "incident_id": sc["id"], "section": section,
            "title": titol, "cause": causa, "resource_ids": sorted(ids), "participant_ids": pids, "proposal_id": None,
            "created_at": at, "status": "open", "afectada": d0, "accio": "Veure alternatives",
            "affected_appointments": [a["id"] for a in hit]})
        repo.insert_notification(conn, {"to": "coord", "channel": "app", "at": at, "text": f"{titol}. {causa}"})
        _log(conn, "incident", sc["id"], None, data, sc["description"], validation="pending")
    return {"scenario": scenario, "alert": alert, "affected": len(hit)}


# ------------------------------------------------------------------ E11: un altre estudi que comparteix recursos
EXTERNAL_ID = "ESTUDI-FICTICI"


def _create_external_study(conn) -> dict:
    if repo.get_study(conn, EXTERNAL_ID):
        raise ApiError(409, "already_exists", "L'estudi fictici ja existeix. Reinicia la demo per tornar-lo a crear.")
    base = next((repo.get_protocol(conn, s) for s in repo.study_ids(conn) if repo.get_protocol(conn, s)), None)
    if not base:
        raise ApiError(409, "no_protocol", "Cal almenys un protocol publicat.")
    t = repo.today(conn)
    # cites que ocupen el PET dies on el nostre estudi voldria venir
    wanted = [("PET", ("PET01", "PET_SALA"), "08:00", "10:00")] * 4   # només PET: la RM és molt escassa i bloquejaria l'estudi
    slots = {}
    for kind, rids, s, e in wanted:
        days = sorted({x["date"] for x in repo.calendar_slots(conn, *_month_bounds(_month_after(t, 2)), [rids[0]])
                       if x["status"] == "FREE" and x["start"] <= s and x["end"] >= e and x["date"] > t})
        used = {(a[0], a[1]) for a in slots.values()}
        pick = next((d for d in days if (d, rids[0]) not in used), None)
        if pick:
            slots[len(slots)] = (pick, rids[0], rids, s, e)
    if not slots:
        raise ApiError(409, "no_free_slots", "No hi ha franges lliures a PET/RM per crear l'estudi fictici.")
    proto = copy.deepcopy(base)
    with transaction(conn):
        repo.create_study(conn, EXTERNAL_ID, "Estudi fictici (altre promotor)", "Promotor extern")
        repo.publish_protocol(conn, EXTERNAL_ID, "1.0", {**proto, "name": "Estudi fictici (altre promotor)",
                                                          "sponsor": "Promotor extern"})
        created = []
        for n, (day, rid, rids, s, e) in enumerate(slots.values(), 1):
            pid = f"F{n:03d}"
            repo.insert_participant(conn, {"id": pid, "study_id": EXTERNAL_ID, "status": "finished",   # no es replanifica: només ocupa recursos
                                           
                                           "d0_preferred": day, "d0_min": day, "d0_max": day, "d0": day,
                                           "max_active_min_day": 240, "attributes": {},
                                           "availability": [{"weekday": w, "start": "08:00", "end": "15:00"} for w in range(1, 6)]})
            aid = repo.insert_appointment(conn, {
                "participant_id": pid, "visit_id": "B", "activity_id": "A06" if rid.startswith("PET") else "A05",
                "date": day, "start": s, "end": e, "resource_ids": list(rids), "status": "confirmed",
                "provisional": False})
            created.append({"id": aid, "participant_id": pid, "date": day, "start": s, "end": e, "resource_ids": list(rids)})
        _log(conn, "study", EXTERNAL_ID, None, {"appointments": [c["id"] for c in created]},
             "Entra un estudi que comparteix recursos")
    return {"study_id": EXTERNAL_ID, "appointments": created}
