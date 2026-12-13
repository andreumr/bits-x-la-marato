"""Lògica de negoci de la API: cicle de vida de les propostes, historial i notificacions.

Regla de la casa: cap agenda canvia fins que coordinació valida (approve). Tot el que fa approve
va dins d'una sola transacció.
"""
from __future__ import annotations

from collections import defaultdict
from datetime import date, datetime

from backend.db import repo
from backend.engine import incidents
from backend.db.connection import transaction

from . import planning
from .deps import ApiError, not_found

WEEKDAYS = ["dilluns", "dimarts", "dimecres", "dijous", "divendres", "dissabte", "diumenge"]


def now(conn) -> str:
    """Data de la demo (fixa) amb l'hora real."""
    return f"{repo.today(conn)}T{datetime.now():%H:%M}"


def human_date(iso: str) -> str:
    d = date.fromisoformat(iso)
    return f"{WEEKDAYS[d.weekday()]} {d.day}/{d.month}"


# ============================================================================ crear propostes
def create_proposal(conn, reason: dict, core: dict, extra: dict | None = None) -> dict:
    """Desa una proposta pendent i la seva alerta (pendent de validació, o crítica si és inviable)."""
    at = now(conn)
    proposal = repo.insert_proposal(conn, {
        "created_at": at, "reason": reason, "status": "pending",
        "feasible": core["feasible"], "alternatives": core["alternatives"],
        "infeasibility": core.get("infeasibility"), "notice": core.get("notice"), "stopped": bool(core.get("stopped")), "resolved": None,
        **(extra or {}),
    })
    inf = proposal["infeasibility"] or {}
    blocking = inf.get("blocking") or {}
    affected = sorted({d["participant_id"] for alt in proposal["alternatives"] for d in alt.get("diff", [])}
                      | set(inf.get("affected", [])))
    resources = sorted({r for alt in proposal["alternatives"] for d in alt.get("diff", [])
                        for side in ("before", "after") if d.get(side) for r in d[side]["resource_ids"]}
                       | set(blocking.get("resources", [])))
    repo.insert_alert(conn, {
        "type": "pending_validation" if proposal["feasible"] else "critical",
        "priority": 2 if proposal["feasible"] else 1,
        "title": ("Proposta pendent de validar: " if proposal["feasible"] else "Sense agenda vàlida: ") + reason["text"],
        "cause": inf.get("cause") or (proposal.get("notice") or {}).get("text") or reason["text"],
        "resource_ids": resources, "participant_ids": affected,
        "proposal_id": proposal["id"], "created_at": at, "status": "open",
    })
    sync_calendar_warnings(conn, core.get("warnings", []), at)
    return proposal


# ============================================================================ avisos (E08)
def sync_calendar_warnings(conn, warnings: list[dict], at: str) -> None:
    """Avisos de calendari sense actualitzar → alertes informatives (type info, sense proposta, no cal fer res).

    Una alerta per recurs, amb kind = "calendar_outdated". No es dupliquen: si ja n'hi ha una d'oberta per al
    mateix recurs, s'actualitza. Es tanquen soles quan el calendari ja està carregat fins on calia."""
    close_stale_calendar_alerts(conn)
    open_by_resource = {a["resource_ids"][0]: a for a in repo.list_alerts(conn, "open")
                        if a.get("kind") == "calendar_outdated"}
    for w in warnings:
        if w.get("kind") != "calendar_outdated":
            continue
        body = {"type": "info", "priority": 4, "kind": w["kind"], "title": w["title"], "cause": w["cause"],
                "resource_ids": w["resource_ids"], "participant_ids": w["participant_ids"],
                "section": w.get("section"), "loaded_until": w.get("loaded_until"),
                "needed_until": w["needed_until"], "proposal_id": None}
        if old := open_by_resource.get(w["resource_ids"][0]):
            repo.update_alert(conn, {**old, **body, "needed_until": max(old["needed_until"], w["needed_until"])})
        else:
            repo.insert_alert(conn, {**body, "created_at": at, "status": "open"})


def close_stale_calendar_alerts(conn) -> None:
    """Tanca els avisos de calendari d'un recurs que ja té la disponibilitat carregada fins on calia."""
    loaded = repo.calendar_loaded_until(conn)
    for a in repo.list_alerts(conn, "open"):
        if a.get("kind") == "calendar_outdated" and loaded.get(a["resource_ids"][0], "") >= a["needed_until"]:
            repo.update_alert(conn, {**a, "status": "resolved"})


# ============================================================================ validar
def _notification_text(conn, changes: list[dict]) -> str:
    if len(changes) > 1:
        return f"AssaigHub: hi ha {len(changes)} canvis a les teves cites. Consulta-les a l'aplicació."
    d = changes[0]
    appt = repo.get_appointment(conn, d["appointment_id"]) if d.get("appointment_id") else None
    name = appt["activity_name"] if appt else d["activity_id"]
    if d["action"] == "cancel":
        return f"AssaigHub: s'ha anul·lat la cita de {name} del {human_date(d['before']['date'])}."
    a = d["after"]
    building = appt["location"]["building"] if appt and appt.get("location") else ""
    verb = "s'ha mogut al" if d["action"] == "move" else "nova cita el"
    return f"AssaigHub: {name}: {verb} {human_date(a['date'])} a les {a['start']}" + \
        (f" (edifici {building})." if building else ".")


def approve(conn, proposal_id: str, profile: str, actor: str) -> dict:
    p = repo.get_proposal(conn, proposal_id)
    if not p:
        raise not_found("la proposta", proposal_id)
    if p["status"] != "pending":
        raise ApiError(409, "proposal_not_pending", f"La proposta {proposal_id} ja està {p['status']}.")
    if not p["feasible"]:
        raise ApiError(409, "proposal_infeasible", "Una proposta sense solució no es pot validar; cal rebutjar-la.")
    alt = next((a for a in p["alternatives"] if a["profile"] == profile), None)
    if not alt:
        raise ApiError(400, "profile_not_found", f"La proposta no té l'alternativa {profile}.")

    # La proposta es va calcular sobre un estat: si alguna cita ha canviat després (o ja s'ha creat), ja no val.
    if why := planning.stale(conn, alt["diff"]):
        raise ApiError(409, "proposal_stale", why)
    bad = planning.violations(conn, alt["diff"])
    if bad:
        raise ApiError(409, "proposal_invalid", "L'agenda resultant incompleix alguna regla.", bad)

    at = now(conn)
    logs, notes = [], []
    with transaction(conn):
        by_participant: dict[str, list[dict]] = {}
        for d in alt["diff"]:
            if d["action"] == "create":
                aid = repo.insert_appointment(conn, {
                    "id": None, "participant_id": d["participant_id"], "visit_id": d["visit_id"],
                    "activity_id": d["activity_id"], **planning._slot(d["after"]), "status": "proposed",
                    "provisional": bool(d["after"].get("provisional")), "proposal_id": proposal_id})
                d = {**d, "appointment_id": aid}
            elif d["action"] == "move":
                repo.update_appointment(conn, d["appointment_id"], **planning._slot(d["after"]),
                                        proposal_id=proposal_id)
            elif d["action"] == "cancel":
                repo.update_appointment(conn, d["appointment_id"], status="cancelled", proposal_id=proposal_id)
            by_participant.setdefault(d["participant_id"], []).append(d)
            logs.append(repo.insert_changelog(conn, {
                "at": at, "actor": actor, "role": "coord", "participant_id": d["participant_id"],
                "entity": {"type": "appointment", "id": d["appointment_id"]},
                "before": d.get("before"), "after": d.get("after"),
                "reason": p["reason"]["text"], "validation": "approved", "proposal_id": proposal_id}))

        # D0 fixat en la planificació inicial
        if p["reason"]["type"] == "initial_plan":
            for x in alt["metrics"].get("per_participant", []):
                if x.get("d0"):
                    repo.update_participant(conn, x["participant_id"], d0=x["d0"])

        # la incidència passa al calendari real (avaria, tancament, nova disponibilitat)
        if p["reason"]["type"] == "incident" and (inc := repo.get_incident(conn, p["reason"]["id"])):
            _persist_incident(conn, inc)

        # canvi de franges que esperava validació (E07)
        if p.get("slot_change"):
            sc = p["slot_change"]
            repo.replace_slots(conn, sc["resource_id"], sc["date"], sc["slots"])
            close_stale_calendar_alerts(conn)
            # Ja l'ha validat coordinació: no cal cap avís informatiu d'aquest mateix canvi
            for al in repo.list_alerts(conn, "open"):
                if al.get("kind") in ("slot_change", "slot_request") and al.get("afectada") == sc["date"] and sc["resource_id"] in al.get("resource_ids", []):
                    repo.update_alert(conn, {**al, "status": "resolved"})

        p["status"] = "approved"
        p["resolved"] = {"at": at, "by": actor, "profile": profile, "reason": None}
        repo.update_proposal(conn, p)
        logs.append(repo.insert_changelog(conn, {
            "at": at, "actor": actor, "role": "coord", "entity": {"type": "proposal", "id": proposal_id},
            "before": {"status": "pending"}, "after": {"status": "approved", "profile": profile},
            "reason": p["reason"]["text"], "validation": "approved", "proposal_id": proposal_id}))
        _close_links(conn, p, "resolved")
        _retire_obsolete(conn, p, at)

        for pid, changes in by_participant.items():
            notes.append(repo.insert_notification(conn, {
                "to": pid, "channel": "sms", "at": at, "text": _notification_text(conn, changes)}))
    return {"proposal": p, "notifications": notes, "changelog": logs}


def reject(conn, proposal_id: str, reason: str, actor: str) -> dict:
    p = repo.get_proposal(conn, proposal_id)
    if not p:
        raise not_found("la proposta", proposal_id)
    if p["status"] != "pending":
        raise ApiError(409, "proposal_not_pending", f"La proposta {proposal_id} ja està {p['status']}.")
    at = now(conn)
    with transaction(conn):
        p["status"] = "rejected"
        p["resolved"] = {"at": at, "by": actor, "profile": None, "reason": reason}
        repo.update_proposal(conn, p)
        repo.insert_changelog(conn, {
            "at": at, "actor": actor, "role": "coord", "entity": {"type": "proposal", "id": proposal_id},
            "before": {"status": "pending"}, "after": {"status": "rejected"},
            "reason": reason, "validation": "rejected", "proposal_id": proposal_id})
        _close_links(conn, p, "rejected")
    return p


def retire(conn, p: dict, why: str, at: str) -> None:
    """Tanca una proposta pendent sense resoldre res més: la sol·licitud o la incidència que l'havia originat
    queden com estaven (p. ex. es torna a calcular, o qui la va causar ja no és a l'estudi). Se'n tanca l'alerta."""
    p["status"] = "rejected"
    p["resolved"] = {"at": at, "by": "system", "profile": None, "reason": why}
    repo.update_proposal(conn, p)
    repo.insert_changelog(conn, {
        "at": at, "actor": "system", "role": "system", "entity": {"type": "proposal", "id": p["id"]},
        "before": {"status": "pending"}, "after": {"status": "rejected"},
        "reason": why, "validation": "rejected", "proposal_id": p["id"]})
    for a in repo.list_alerts(conn, "open"):
        if a.get("proposal_id") == p["id"]:
            repo.update_alert(conn, {**a, "status": "resolved"})


def people(p: dict) -> set[str]:
    """Participants que toca o deixa afectats una proposta."""
    return ({d["participant_id"] for alt in p.get("alternatives", []) for d in alt.get("diff", [])}
            | set((p.get("infeasibility") or {}).get("affected", [])))


def _retire_obsolete(conn, approved: dict, at: str) -> None:
    """Les altres propostes pendents que, després de validar-ne una, ja no es poden aplicar (p. ex. una planificació
    anterior dels mateixos participants) es tanquen com a rebutjades, amb el motiu, i se'n tanca l'alerta."""
    for item in repo.list_proposals(conn, "pending"):
        other = repo.get_proposal(conn, item["id"])
        if not other or other["id"] == approved["id"] or not other["feasible"]:
            continue
        reasons = [planning.stale(conn, a["diff"]) for a in other["alternatives"]]
        if not reasons or not all(reasons):
            continue  # alguna alternativa encara es pot aplicar: la decideix la coordinació
        why = f"Obsoleta després de validar {approved['id']}: {reasons[0]}"
        other["status"] = "rejected"
        other["resolved"] = {"at": at, "by": "system", "profile": None, "reason": why}
        repo.update_proposal(conn, other)
        repo.insert_changelog(conn, {
            "at": at, "actor": "system", "role": "system", "entity": {"type": "proposal", "id": other["id"]},
            "before": {"status": "pending"}, "after": {"status": "rejected"},
            "reason": why, "validation": "rejected", "proposal_id": other["id"]})
        _close_links(conn, other, "rejected")


def _persist_incident(conn, inc: dict) -> None:
    """Desa a la BD l'efecte durador d'una incidència validada (les cites ja les mou el diff)."""
    if inc["type"] in ("BLOCK_RESOURCE", "BLOCK_GROUP"):
        if inc["type"] == "BLOCK_GROUP":
            ids = {r["id"] for r in repo.resources(conn) if r["group_id"] == inc["target_id"]}
        else:
            ids = {inc["target_id"]}
        date_to = inc.get("date_to") or inc["date_from"]
        mini = {"catalog": {"calendar_slots": repo.calendar_slots(conn, inc["date_from"], date_to, sorted(ids))}}
        incidents.block_resources(mini, ids, inc["date_from"], date_to, inc.get("start"), inc.get("end"))
        days = defaultdict(list)
        for s in mini["catalog"]["calendar_slots"]:
            days[(s["resource_id"], s["date"])].append(s)
        for (rid, day), slots in days.items():
            repo.replace_slots(conn, rid, day, slots)
    elif inc["type"] == "LIMIT_AVAILABILITY":
        avail = inc.get("availability") or incidents.parse_availability(inc.get("description") or "")
        repo.replace_availability(conn, inc["target_id"], avail)


def _close_links(conn, p: dict, outcome: str) -> None:
    """Tanca l'alerta, la incidència i la sol·licitud lligades a la proposta."""
    for a in repo.list_alerts(conn, "open"):
        if a.get("proposal_id") == p["id"]:
            repo.update_alert(conn, {**a, "status": "resolved"})
    kind, ref = p["reason"]["type"], p["reason"].get("id")
    if kind == "incident" and ref and (inc := repo.get_incident(conn, ref)):
        repo.update_incident(conn, {**inc, "status": "resolved" if outcome == "resolved" else "open"})
    if kind == "request" and ref and (req := repo.get_request(conn, ref)):
        repo.update_request(conn, {**req, "status": outcome})
        if (text := _request_reply(conn, p, req, outcome)):
            repo.insert_notification(conn, {"to": req["participant_id"], "channel": "chat", "from": "coord",
                                            "at": p["resolved"]["at"], "text": text})


def _request_reply(conn, p: dict, req: dict, outcome: str) -> str | None:
    """Missatge al xat del participant quan coordinació resol la seva sol·licitud de canviar o anul·lar una cita.
    Les que tanca el sistema (proposta obsoleta) no s'expliquen al participant: no és una resposta de coordinació."""
    res = p.get("resolved") or {}
    if res.get("by") == "system":
        return None
    if req.get("origin") == "professional":
        # Activitat no realitzada: el participant només ha de saber la nova cita (si es reprograma)
        if outcome != "resolved":
            return None
    appt = repo.get_appointment(conn, req.get("appointment_id") or "")
    what = f"la cita de {appt['activity_name']} del {human_date(appt['date'])}" if appt else "la teva cita"
    verb = "anul·lar" if req.get("type") == "cancel" else "canviar"
    if outcome == "rejected":
        why = f" Motiu: {res['reason'].rstrip('.')}." if res.get("reason") else ""
        return (f"Hem revisat la teva sol·licitud per {verb} {what} i no l'hem pogut atendre.{why} "
                "La cita es manté com estava. Si ho necessites, escriu-nos i ho mirem.")
    if req.get("type") == "cancel":
        return f"Fet: hem anul·lat {what}, tal com demanaves."
    alt = next((a for a in p.get("alternatives", []) if a["profile"] == res.get("profile")), None)
    new = next((d["after"] for d in (alt or {}).get("diff", [])
                if d.get("appointment_id") == req.get("appointment_id") and d.get("after")), None)
    if new and req.get("origin") == "professional":
        return (f"Cal repetir {what}, que no s'ha pogut fer correctament. "
                f"La nova cita és el {human_date(new['date'])} a les {new['start']}.")
    if new:
        return f"Fet: hem canviat {what}. Ara és el {human_date(new['date'])} a les {new['start']}."
    return f"Hem resolt la teva sol·licitud per {verb} {what}. Consulta les teves cites per veure com queden."
