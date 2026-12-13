"""Captura de dades de visita (repte 03): plantilla per visita i professional, registre, curs clínic i retorn a gestió.

Prototip amb dades simulades: no substitueix ni modifica cap sistema clínic. Tot queda a l'historial de canvis.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from backend.clinic import store, templates as TPL
from backend.db import repo
from backend.db.connection import transaction
from backend.engine import textos as T

from .. import services
from ..deps import ApiError, Role, get_conn, not_found, require

router = APIRouter(tags=["visita"])
staff = require("coord", "section")  # la vista de professional parla com a coordinació (X-Role: coord)


def _ctx(conn, pid: str, visit_id: str, section: str):
    store.ensure(conn)
    p = repo.get_participant_record(conn, pid)
    if not p:
        raise not_found("el participant", pid)
    proto = repo.get_protocol(conn, p["study_id"])
    if not proto:
        raise ApiError(409, "no_protocol", f"L'estudi {p['study_id']} no té cap protocol publicat.")
    if visit_id not in {v["id"] for v in proto["visits"]}:
        raise not_found("la visita", visit_id)
    if section not in TPL.SECTION_NAME:
        raise ApiError(400, "invalid_section", "Secció desconeguda: " + section)
    tpl = TPL.build(proto, visit_id, section, p, group_sections(conn))
    if not tpl["sections"]:
        raise ApiError(404, "nothing_to_record",
                       f"A la visita {visit_id} no hi ha cap activitat de {TPL.SECTION_NAME[section]} per a {pid}.")
    return p, proto, tpl


def group_sections(conn) -> dict[str, str]:
    """Grup de recursos → secció que els gestiona (per saber quin professional fa cada activitat)."""
    out: dict[str, str] = {}
    for r in repo.resources(conn):
        if r.get("section") and r.get("group_id"):
            out.setdefault(r["group_id"], r["section"])
    return out


def _appointments(conn, pid: str, visit_id: str, tpl: dict) -> dict[str, dict]:
    ids = {s["activity_id"] for s in tpl["sections"]}
    return {a["activity_id"]: a for a in repo.list_appointments(conn, participant_id=pid)
            if a["visit_id"] == visit_id and a["activity_id"] in ids and a["status"] != "cancelled"}


def _visit_date(appts: dict[str, dict]) -> str | None:
    return min((a["date"] for a in appts.values()), default=None)


def _pending_results(conn, pid: str, proto: dict) -> list[dict]:
    """Resultats de proves fetes (registres validats) que encara no són disponibles, o que ja ho són."""
    acts = {a["id"]: a for a in proto["activities"]}
    now = services.now(conn)
    out = []
    for rec in store.records(conn, pid, "validated"):
        for aid, st in rec.get("activities", {}).items():
            delay = acts.get(aid, {}).get("result_delay")
            if st.get("status") != "done" or not delay or not st.get("date"):
                continue
            day, at = store.ready(st["date"], delay)
            out.append({"activity_id": aid, "visit_id": rec["visit_id"], "label": f"resultat de {acts[aid]['name']}",
                        "ready_on": day, "ready_at": at, "status": "pending" if f"{day}T{at}" > now else "available"})
    return sorted(out, key=lambda x: (x["ready_on"], x["ready_at"]))


def _continuity(conn, pid: str, proto: dict, visit_id: str, tpl: dict) -> dict:
    """El que el professional ha de tenir davant: dades prèvies, AE actius, medicació, puntuacions i pendents."""
    idx = TPL.visit_index(proto, visit_id)
    earlier = [r for r in store.records(conn, pid, "validated") if TPL.visit_index(proto, r["visit_id"]) < idx]
    earlier.sort(key=lambda r: TPL.visit_index(proto, r["visit_id"]))
    previous: dict[str, dict] = {}
    for rec in earlier:  # l'últim valor de cada camp en una visita anterior
        for aid, st in rec.get("activities", {}).items():
            if st.get("status") == "done":
                for k, v in (st.get("values") or {}).items():
                    if v not in (None, ""):
                        previous.setdefault(aid, {})[k] = {"value": v, "visit_id": rec["visit_id"]}
    kinds = {a["id"]: TPL.kind(a) for a in proto["activities"]}
    scores = []
    for rec in earlier:
        for aid, st in rec.get("activities", {}).items():
            keys = TPL.SCORES.get(kinds.get(aid))
            if keys and st.get("status") == "done":
                scores.append({"visit_id": rec["visit_id"], "date": st.get("date"),
                               **{k: (st.get("values") or {}).get(k) for k in keys}})
    aes, meds = store.items(conn, pid, "ae"), store.items(conn, pid, "med")
    return {
        "adverse_events": {"active": [a for a in aes if a.get("status") != "resolved"],
                           "resolved": [a for a in aes if a.get("status") == "resolved"]},
        "medications": {"active": [m for m in meds if m.get("status") != "stopped"],
                        "stopped": [m for m in meds if m.get("status") == "stopped"]},
        "previous": previous, "scores": scores, "pending_results": _pending_results(conn, pid, proto),
        "earlier_visits": [{"visit_id": r["visit_id"], "section": r["section"], "validated_at": r.get("validated_at")}
                           for r in earlier],
    }


def _new_record(conn, p: dict, tpl: dict, visit_id: str, section: str) -> dict:
    """Esborrany nou: els AE actius i la medicació vigent ja hi són (continuïtat), i els valors per defecte."""
    acts = {s["activity_id"]: {"status": None, "values": {x["id"]: x["default"] for x in s["fields"] if "default" in x}}
            for s in tpl["sections"]}
    blocks = {b for s in tpl["sections"] for b in s["blocks"]}
    return {"id": store.record_id(p["id"], visit_id, section), "participant_id": p["id"], "study_id": p["study_id"],
            "visit_id": visit_id, "section": section, "status": "draft", "activities": acts,
            "adverse_events": [a for a in store.items(conn, p["id"], "ae") if a.get("status") != "resolved"]
            if "adverse_events" in blocks else [],
            "medications": [m for m in store.items(conn, p["id"], "med") if m.get("status") != "stopped"]
            if "medications" in blocks else [],
            "course": "", "created_at": None, "updated_at": None, "amendments": []}


def _view(conn, pid: str, visit_id: str, section: str) -> dict:
    p, proto, tpl = _ctx(conn, pid, visit_id, section)
    rec = store.get_record(conn, pid, visit_id, section) or _new_record(conn, p, tpl, visit_id, section)
    appts = _appointments(conn, pid, visit_id, tpl)
    return {"template": tpl, "record": rec, "continuity": _continuity(conn, pid, proto, visit_id, tpl),
            "appointments": appts, "date": _visit_date(appts), "missing": TPL.missing(tpl, proto, rec),
            "simulation": "Prototip amb dades simulades: no substitueix ni modifica cap sistema clínic."}


@router.get("/participants/{pid}/visits/{visit_id}/record", dependencies=[Depends(staff)])
def get_record(pid: str, visit_id: str, section: str, conn=Depends(get_conn)):
    return _view(conn, pid, visit_id, section)


class RecordIn(BaseModel):
    activities: dict = {}
    adverse_events: list[dict] = []
    medications: list[dict] = []
    course: str = ""


def _merge(conn, pid, visit_id, section, body: RecordIn) -> tuple[dict, dict, dict, dict]:
    p, proto, tpl = _ctx(conn, pid, visit_id, section)
    rec = store.get_record(conn, pid, visit_id, section) or _new_record(conn, p, tpl, visit_id, section)
    if rec["status"] == "validated":
        raise ApiError(409, "record_validated", "Aquest registre ja està validat. Per canviar-lo, esmena'l amb un motiu.")
    known = {s["activity_id"] for s in tpl["sections"]}
    rec = {**rec, "activities": {k: v for k, v in body.activities.items() if k in known} or rec["activities"],
           "adverse_events": body.adverse_events, "medications": body.medications, "course": body.course}
    return p, proto, tpl, rec


@router.put("/participants/{pid}/visits/{visit_id}/record", dependencies=[Depends(staff)])
def save_record(pid: str, visit_id: str, section: str, body: RecordIn, conn=Depends(get_conn)):
    """Desa l'esborrany (es pot fer tantes vegades com calgui; no canvia res de la gestió)."""
    p, proto, tpl, rec = _merge(conn, pid, visit_id, section, body)
    at = services.now(conn)
    with transaction(conn):
        store.save_record(conn, {**rec, "created_at": rec.get("created_at") or at, "updated_at": at})
    return _view(conn, pid, visit_id, section)


@router.post("/participants/{pid}/visits/{visit_id}/record/draft", dependencies=[Depends(staff)])
def draft_course(pid: str, visit_id: str, section: str, body: RecordIn, conn=Depends(get_conn)):
    """Esborrany del curs clínic a partir del que hi ha a la plantilla (no es desa: el professional el revisa)."""
    p, proto, tpl, rec = _merge(conn, pid, visit_id, section, body)
    appts = _appointments(conn, pid, visit_id, tpl)
    acts = {a["id"]: a for a in proto["activities"]}
    pending = []
    for aid, st in rec["activities"].items():
        delay = acts.get(aid, {}).get("result_delay")
        if st.get("status") == "done" and delay and aid in appts:
            day, at = store.ready(appts[aid]["date"], delay)
            pending.append({"label": f"resultat de {acts[aid]['name']}", "ready_on": day, "ready_at": at})
    return {"course": TPL.draft_course(tpl, proto, pid, rec, _visit_date(appts), pending)}


@router.post("/participants/{pid}/visits/{visit_id}/record/validate", dependencies=[Depends(staff)])
def validate_record(pid: str, visit_id: str, section: str, body: RecordIn, role: Role = Depends(staff),
                    conn=Depends(get_conn)):
    """El professional valida el registre i torna a gestió: cites fetes, les no realitzades a reprogramar
    (sol·licitud a coordinació), AE i medicació actualitzats, resultats pendents. Tot a l'historial."""
    p, proto, tpl, rec = _merge(conn, pid, visit_id, section, body)
    falta = TPL.missing(tpl, proto, rec)
    if falta:
        raise ApiError(400, "record_incomplete", "Falten dades per validar el registre.", {"missing": falta})
    appts = _appointments(conn, pid, visit_id, tpl)
    at = services.now(conn)
    actor = f"professional:{section}"
    names = {s["activity_id"]: s["name"] for s in tpl["sections"]}
    done, replan, new_aes = [], [], []
    with transaction(conn):
        for aid, st in rec["activities"].items():
            a = appts.get(aid)
            if a:
                st["date"], st["appointment_id"] = a["date"], a["id"]
            if st["status"] == "done" and a and a["status"] != "done":
                repo.update_appointment(conn, a["id"], status="done")
                repo.insert_changelog(conn, {
                    "at": at, "actor": actor, "role": "professional", "participant_id": pid,
                    "entity": {"type": "appointment", "id": a["id"]}, "before": {"status": a["status"]},
                    "after": {"status": "done"}, "reason": f"Feta i registrada ({visit_id})", "validation": "approved"})
                done.append(a["id"])
            elif st["status"] == "not_done" and a and a["status"] in ("proposed", "confirmed"):
                why = next((r["label"] for r in TPL.NOT_DONE_REASONS if r["id"] == st.get("reason")), st.get("reason"))
                extra = f": {st['reason_text'].strip()}" if (st.get("reason_text") or "").strip() else ""
                req = repo.insert_request(conn, {
                    "participant_id": pid, "type": "change", "appointment_id": a["id"], "origin": "professional",
                    "section": section, "message": f"{names[aid]} no s'ha pogut fer correctament ({why}{extra}). "
                                                   f"Cal tornar-la a programar.",
                    "created_at": at, "status": "pending", "proposal_id": None})
                repo.insert_notification(conn, {"to": "coord", "channel": "app", "at": at,
                                                "text": f"{TPL.SECTION_NAME[section]}: {pid} — {req['message']}"})
                replan.append(req)
        rec["adverse_events"] = [store.save_item(conn, pid, "ae", {**ae, "status": ae.get("status") or "active",
                                                                   "recorded_in": ae.get("recorded_in") or visit_id})
                                 for ae in rec["adverse_events"]]
        new_aes = [ae for ae, orig in zip(rec["adverse_events"], body.adverse_events) if not orig.get("id")]
        rec["medications"] = [store.save_item(conn, pid, "med", {**m, "status": m.get("status") or "active",
                                                                 "recorded_in": m.get("recorded_in") or visit_id})
                              for m in rec["medications"]]
        for ae in new_aes:
            repo.insert_alert(conn, {
                "type": "operational", "priority": 2 if ae.get("severity") == "Greu" else 5, "kind": "adverse_event",
                "title": f"{pid}: nou esdeveniment advers ({(ae.get('severity') or '').lower()}) a la visita {visit_id}",
                "cause": f"{ae['term']}, des {T.el_dia(ae['onset'])}. Relació: {(ae.get('relation') or 'no indicada').lower()}. "
                         "Registrat pel professional; queda actiu fins que es resolgui.",
                "resource_ids": [], "participant_ids": [pid], "proposal_id": None, "created_at": at,
                "status": "open", "href": f"ruta.html?id={pid}", "accio": "Obrir la fitxa"})
        rec.update(status="validated", validated_at=at, validated_by=actor, updated_at=at,
                   created_at=rec.get("created_at") or at)
        store.save_record(conn, rec)
        repo.insert_changelog(conn, {
            "at": at, "actor": actor, "role": "professional", "participant_id": pid,
            "entity": {"type": "visit_record", "id": rec["id"]}, "before": {"status": "draft"},
            "after": {"status": "validated", "done": done, "replan_requests": [r["id"] for r in replan],
                      "new_adverse_events": [a["id"] for a in new_aes]},
            "reason": f"Registre de la visita {visit_id} ({TPL.SECTION_NAME[section]}) validat", "validation": "approved"})
    view = _view(conn, pid, visit_id, section)
    return {**view, "effects": {"done_appointments": done, "replan_requests": replan,
                                "new_adverse_events": new_aes,
                                "pending_results": [x for x in view["continuity"]["pending_results"]
                                                    if x["visit_id"] == visit_id]}}


class ReopenIn(BaseModel):
    reason: str


@router.post("/participants/{pid}/visits/{visit_id}/record/reopen", dependencies=[Depends(staff)])
def reopen_record(pid: str, visit_id: str, section: str, body: ReopenIn, conn=Depends(get_conn)):
    """Esmena d'un registre validat: torna a esborrany amb el motiu, que queda al registre i a l'historial."""
    _ctx(conn, pid, visit_id, section)
    rec = store.get_record(conn, pid, visit_id, section)
    if not rec or rec["status"] != "validated":
        raise ApiError(409, "record_not_validated", "Només es pot esmenar un registre validat.")
    if not body.reason.strip():
        raise ApiError(400, "reason_required", "Cal el motiu de l'esmena.")
    at = services.now(conn)
    with transaction(conn):
        rec["amendments"] = [*rec.get("amendments", []), {"at": at, "reason": body.reason.strip(),
                                                         "previous_course": rec.get("course")}]
        rec.update(status="draft", updated_at=at)
        store.save_record(conn, rec)
        repo.insert_changelog(conn, {
            "at": at, "actor": f"professional:{section}", "role": "professional", "participant_id": pid,
            "entity": {"type": "visit_record", "id": rec["id"]}, "before": {"status": "validated"},
            "after": {"status": "draft"}, "reason": "Esmena: " + body.reason.strip(), "validation": "approved"})
    return _view(conn, pid, visit_id, section)


@router.get("/record-templates")
def record_templates():
    """Plantilles de registre per tipus de prova (per triar-les a l'editor del protocol)."""
    return {"items": TPL.catalog()}


@router.get("/visit-records", dependencies=[Depends(staff)])
def list_records(section: str | None = None, conn=Depends(get_conn)):
    """Estat dels registres (per marcar a l'agenda quines visites estan en esborrany o validades)."""
    store.ensure(conn)
    sql, params = "SELECT id, participant_id, visit_id, section, status, updated_at FROM visit_records", ()
    if section:
        sql, params = sql + " WHERE section = ?", (section,)
    return {"items": [dict(r) for r in conn.execute(sql + " ORDER BY updated_at DESC", params)]}


@router.get("/participants/{pid}/clinical", dependencies=[Depends(staff)])
def clinical_summary(pid: str, conn=Depends(get_conn)):
    """Retorn a gestió: AE (actius i historial), medicació, resultats pendents, tasques de seguiment i registres."""
    store.ensure(conn)
    p = repo.get_participant_record(conn, pid)
    if not p:
        raise not_found("el participant", pid)
    proto = repo.get_protocol(conn, p["study_id"])
    aes, meds = store.items(conn, pid, "ae"), store.items(conn, pid, "med")
    pending = _pending_results(conn, pid, proto) if proto else []
    tasks = [{"kind": "result", "text": f"Revisar el {x['label']} (visita {x['visit_id']}), disponible "
                                         f"{T.el_dia(x['ready_on'])} a les {x['ready_at']}."}
             for x in pending if x["status"] == "pending"]
    tasks += [{"kind": "ae", "text": f"Seguiment de l'esdeveniment advers «{a['term']}» a la propera visita."}
              for a in aes if a.get("status") != "resolved"]
    tasks += [{"kind": "replan", "request_id": r["id"], "text": r["message"]}
              for r in repo.list_requests(conn, "pending", pid) if r.get("origin") == "professional"]
    return {"adverse_events": {"active": [a for a in aes if a.get("status") != "resolved"],
                               "resolved": [a for a in aes if a.get("status") == "resolved"]},
            "medications": {"active": [m for m in meds if m.get("status") != "stopped"],
                            "stopped": [m for m in meds if m.get("status") == "stopped"]},
            "pending_results": pending, "tasks": tasks,
            "records": [{k: r.get(k) for k in ("id", "visit_id", "section", "status", "validated_at", "validated_by")}
                        for r in store.records(conn, pid)]}
