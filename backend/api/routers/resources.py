"""C6 Agenda i recursos, R1 La meva secció, incidències."""
from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel

from backend.db import repo
from backend.db.connection import transaction

from .. import planning, services
from ..deps import ApiError, Role, coord_only, get_conn, not_found, require

router = APIRouter()


def _section(role: Role) -> str | None:
    return role.id if role.kind == "section" else None


@router.get("/resources")
def list_resources(role: Role = Depends(require("coord", "section")), conn=Depends(get_conn)):
    return {"items": repo.resources(conn, _section(role))}


@router.get("/resources/calendar")
def calendar(date_from: str = Query(alias="from"), to: str = Query(), group: str | None = None,
             role: Role = Depends(require("coord", "section")), conn=Depends(get_conn)):
    if to < date_from:
        raise ApiError(400, "invalid_range", "La data final és anterior a la inicial.")
    return repo.calendar(conn, date_from, to, group, _section(role))


# ------------------------------------------------------------------ franges (E07)
class SlotIn(BaseModel):
    start: str
    end: str
    status: Literal["FREE", "BUSY"]
    reference: str | None = None   # motiu d'una franja bloquejada (es veu a Recursos)


class SlotsIn(BaseModel):
    date: str
    slots: list[SlotIn]
    reason: str = ""   # motiu del canvi (el responsable de secció l'ha d'escriure)
    silent: bool = False   # no avisar coordinació (publicació d'un mes sencer: avisa una sola vegada)


def _affected(conn, resource_id: str, day: str, slots: list[dict]) -> list[dict]:
    """Cites (no provisionals) del recurs aquell dia que ja no caben en cap franja FREE nova."""
    buffer = repo.get_setting(conn, "post_buffer_min")
    m = lambda t: int(t[:2]) * 60 + int(t[3:])  # noqa: E731
    free = [(m(s["start"]), m(s["end"])) for s in slots if s["status"] == "FREE"]
    out = []
    for a in repo.list_appointments(conn, day, day):
        if resource_id in a["resource_ids"] and not a["provisional"]:
            a0, a1 = m(a["start"]), m(a["end"]) + buffer
            if not any(f0 <= a0 and a1 <= f1 for f0, f1 in free):
                out.append(a)
    return out


@router.put("/resources/{resource_id}/slots")
def edit_slots(resource_id: str, body: SlotsIn, dry_run: bool = False,
               role: Role = Depends(require("coord", "section")), conn=Depends(get_conn)):
    res = next((r for r in repo.resources(conn) if r["id"] == resource_id), None)
    if not res:
        raise not_found("el recurs", resource_id)
    if role.kind == "section" and res["section"] != role.id:
        raise ApiError(403, "forbidden", "Només pots editar els recursos de la teva secció.")
    slots = [s.model_dump() for s in body.slots]
    affected = _affected(conn, resource_id, body.date, slots)
    if dry_run:
        return {"affected_appointments": affected, "requires_validation": bool(affected)}

    at = services.now(conn)
    change = {"resource_id": resource_id, "date": body.date, "slots": slots}
    if not affected:
        with transaction(conn):
            before = repo.calendar_slots(conn, body.date, body.date, [resource_id])
            repo.replace_slots(conn, resource_id, body.date, slots)
            repo.insert_changelog(conn, {
                "at": at, "actor": role.header, "role": role.kind, "entity": {"type": "resource", "id": resource_id},
                "before": {"date": body.date, "slots": before}, "after": change,
                "reason": body.reason.strip() or "Canvi de franges", "validation": "not_required"})
            services.close_stale_calendar_alerts(conn)  # la secció ha carregat disponibilitat (E08)
            if role.kind == "section" and not body.silent:
                # Encara que no afecti cap cita, coordinació ho veu a Avisos (només informatiu)
                motiu = body.reason.strip() or "sense motiu"
                title = f"{res['section'].capitalize()} ha modificat les franges de {res['name']} el {services.human_date(body.date)}"
                repo.insert_alert(conn, {"type": "info", "priority": 4, "kind": "slot_change", "section": role.id, "title": title,
                                         "cause": f"Motiu: {motiu}. No afecta cap cita planificada.", "resource_ids": [resource_id],
                                         "participant_ids": [], "proposal_id": None, "created_at": at, "status": "open",
                                         "afectada": body.date, "href": "agenda.html", "accio": "Veure a Recursos"})
                repo.insert_notification(conn, {"to": "coord", "channel": "app", "at": at, "text": f"{title}. Motiu: {motiu}"})
        return {"saved": True, "proposal_id": None}

    # Afecta cites: el canvi queda pendent fins que coordinació validi la proposta.
    reason = {"type": "slot_change", "id": resource_id,
              "text": f"Canvi de franges de {res['name']} el {services.human_date(body.date)}" + (f" · Motiu: {body.reason.strip()}" if body.reason.strip() else "")}
    if role.kind == "section":
        # El responsable no espera el motor: la sol·licitud arriba a coordinació a l'instant i les alternatives
        # es calculen quan coordinació l'obre (POST /alerts/{id}/propose).
        motiu = body.reason.strip() or "sense motiu"
        title = f"{res['section'].capitalize()} demana modificar les franges de {res['name']} el {services.human_date(body.date)}"
        with transaction(conn):
            alert = repo.insert_alert(conn, {
                "type": "pending_validation", "priority": 2, "kind": "slot_request", "section": role.id, "title": title,
                "cause": f"Motiu: {motiu}. Afecta {len(affected)} {'cita planificada' if len(affected) == 1 else 'cites planificades'}.",
                "resource_ids": [resource_id], "participant_ids": sorted({a["participant_id"] for a in affected}),
                "proposal_id": None, "created_at": at, "status": "open", "afectada": body.date,
                "slot_change": change, "reason": reason, "accio": "Veure alternatives"})
            repo.insert_notification(conn, {"to": "coord", "channel": "app", "at": at, "text": f"{title}. Motiu: {motiu}"})
        return {"saved": False, "proposal_id": None, "request_id": alert["id"]}
    core = planning.propose(conn, reason, scenario_key=f"slots_{resource_id}_{body.date}", slot_change=change)
    with transaction(conn):
        proposal = services.create_proposal(conn, reason, core, extra={"slot_change": change})
    return {"saved": False, "proposal_id": proposal["id"]}


# ------------------------------------------------------------------ incidències
class IncidentIn(BaseModel):
    scenario: str | None = None  # E01…E06: agafa la resta de camps dels CSV
    type: Literal["BLOCK_RESOURCE", "CANCEL_APPOINTMENT", "RESULT_DELAY", "LIMIT_AVAILABILITY",
                  "BLOCK_GROUP"] | None = None
    target_id: str | None = None
    date_from: str | None = None
    date_to: str | None = None
    start: str | None = None
    end: str | None = None
    reference: str | None = None
    description: str = ""


@router.get("/incidents/scenarios", dependencies=[Depends(coord_only)])
def incident_scenarios(conn=Depends(get_conn)):
    return {"items": repo.incident_scenarios(conn)}


@router.get("/incidents", dependencies=[Depends(coord_only)])
def list_incidents(status: str | None = None, conn=Depends(get_conn)):
    return {"items": repo.list_incidents(conn, status)}


@router.post("/incidents", status_code=201, dependencies=[Depends(coord_only)])
def create_incident(body: IncidentIn, conn=Depends(get_conn)):
    if body.scenario:
        sc = next((s for s in repo.incident_scenarios(conn) if s["id"] == body.scenario), None)
        if not sc:
            raise not_found("l'escenari", body.scenario)
        period = (sc.get("period") or "").split("/")
        data = {"type": sc["type"], "target_id": sc["target_id"], "date_from": period[0] or None,
                "date_to": period[-1] or None, "start": sc["start"], "end": sc["end"],
                "reference": sc.get("reference"), "description": sc["description"]}
        inc_id = None if repo.get_incident(conn, sc["id"]) else sc["id"]
    else:
        if not body.type or not body.target_id:
            raise ApiError(400, "invalid_incident", "Cal indicar el tipus i l'objectiu de la incidència.")
        data = body.model_dump(exclude={"scenario"})
        inc_id = None
    incident = {**data, "id": inc_id, "status": "pending_validation", "proposal_id": None,
                "scenario": body.scenario, "created_at": services.now(conn)}

    reason = {"type": "incident", "id": inc_id or "(nova)", "text": data["description"] or data["type"]}
    core = planning.propose(conn, reason, scenario_key=body.scenario, incident=incident)
    with transaction(conn):
        incident = repo.insert_incident(conn, incident)
        reason["id"] = incident["id"]
        proposal = services.create_proposal(conn, reason, core)
        incident = {**incident, "proposal_id": proposal["id"]}
        repo.update_incident(conn, incident)
        repo.insert_changelog(conn, {
            "at": incident["created_at"], "actor": "coord", "role": "coord",
            "entity": {"type": "incident", "id": incident["id"]}, "before": None, "after": data,
            "reason": data["description"], "validation": "pending", "proposal_id": proposal["id"]})
    return {"incident": incident, "proposal": proposal}
