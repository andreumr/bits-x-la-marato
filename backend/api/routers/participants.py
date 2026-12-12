"""C5 Fitxa del participant, P1 Les meves cites, sol·licituds (E10) i cites."""
from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel

from backend.db import repo
from backend.db.connection import transaction

from .. import planning, services
from ..deps import ApiError, Role, coord_only, get_conn, not_found, require

router = APIRouter()


@router.get("/participants/{participant_id}")
def get_participant(participant_id: str, role: Role = Depends(require("coord", "participant")),
                    conn=Depends(get_conn)):
    if role.kind == "participant" and role.id != participant_id:
        raise ApiError(403, "forbidden", "Només pots veure les teves cites.")
    route = repo.get_participant(conn, participant_id, include_history=role.kind == "coord")
    if not route:
        raise not_found("el participant", participant_id)
    return route


@router.get("/appointments", dependencies=[Depends(coord_only)])
def list_appointments(date_from: str | None = Query(default=None, alias="from"), to: str | None = None,
                      conn=Depends(get_conn)):
    return {"from": date_from, "to": to, "items": repo.list_appointments(conn, date_from, to)}


@router.post("/appointments/{appointment_id}/done", dependencies=[Depends(coord_only)])
def mark_done(appointment_id: str, conn=Depends(get_conn)):
    a = repo.get_appointment(conn, appointment_id)
    if not a:
        raise not_found("la cita", appointment_id)
    if a["status"] == "cancelled":
        raise ApiError(409, "appointment_cancelled", "Una cita anul·lada no es pot marcar com a feta.")
    with transaction(conn):
        repo.update_appointment(conn, appointment_id, status="done")
        repo.insert_changelog(conn, {
            "at": services.now(conn), "actor": "coord", "role": "coord", "participant_id": a["participant_id"],
            "entity": {"type": "appointment", "id": appointment_id}, "before": {"status": a["status"]},
            "after": {"status": "done"}, "reason": "Cita feta", "validation": "approved"})
    return repo.get_appointment(conn, appointment_id)


# ------------------------------------------------------------------ sol·licituds
class RequestIn(BaseModel):
    type: Literal["confirm", "cancel", "change", "question"]
    appointment_id: str | None = None
    message: str = ""


@router.post("/requests", status_code=201)
def create_request(body: RequestIn, role: Role = Depends(require("participant")), conn=Depends(get_conn)):
    pid = role.id
    appt = None
    if body.type != "question" or body.appointment_id:
        appt = repo.get_appointment(conn, body.appointment_id or "")
        if not appt or appt["participant_id"] != pid:
            raise ApiError(404, "not_found", "No tens cap cita amb aquest identificador.")
        if appt["status"] == "cancelled":
            raise ApiError(409, "appointment_cancelled", "Aquesta cita ja està anul·lada.")
    at = services.now(conn)

    with transaction(conn):
        req = repo.insert_request(conn, {
            "participant_id": pid, "type": body.type, "appointment_id": body.appointment_id,
            "message": body.message, "created_at": at, "status": "pending", "proposal_id": None})

        if body.type == "confirm":
            # Confirmar no mou res: s'aplica al moment (contracte, decisió 3).
            repo.update_appointment(conn, appt["id"], status="confirmed")
            req = {**req, "status": "resolved"}
            repo.update_request(conn, req)
            repo.insert_changelog(conn, {
                "at": at, "actor": pid, "role": "participant", "participant_id": pid,
                "entity": {"type": "appointment", "id": appt["id"]}, "before": {"status": appt["status"]},
                "after": {"status": "confirmed"}, "reason": "Confirmada pel participant", "validation": "not_required"})
            return req

        repo.insert_changelog(conn, {
            "at": at, "actor": pid, "role": "participant", "participant_id": pid,
            "entity": {"type": "request", "id": req["id"]}, "before": None,
            "after": {"type": body.type, "appointment_id": body.appointment_id},
            "reason": body.message or "Sol·licitud del participant", "validation": "pending"})
        repo.insert_notification(conn, {"to": "coord", "channel": "email", "at": at,
                                        "text": f"Nova sol·licitud de {pid} ({body.type}): {body.message}"})

    if body.type in ("change", "cancel"):
        # La cita no canvia: es crea una proposta pendent, si el motor (o un precalculat) la pot fer.
        verb = "canviar" if body.type == "change" else "anul·lar"
        reason = {"type": "request", "id": req["id"],
                  "text": f"{pid} demana {verb} la cita de {appt['activity_name']} del {services.human_date(appt['date'])}"}
        try:
            # Replanificació conjunta (com les incidències): si cal, es mouen cites d'altres participants.
            core = planning.propose(conn, reason, scenario_key=f"request_{appt['id']}",
                                   request={"appointment_id": appt["id"]})
        except planning.EngineUnavailable:
            return req  # queda a la safata de coordinació sense proposta
        with transaction(conn):
            proposal = services.create_proposal(conn, reason, core)
            req = {**req, "proposal_id": proposal["id"]}
            repo.update_request(conn, req)
    return req


@router.get("/requests", dependencies=[Depends(coord_only)])
def list_requests(status: str | None = None, conn=Depends(get_conn)):
    return {"items": repo.list_requests(conn, status)}
