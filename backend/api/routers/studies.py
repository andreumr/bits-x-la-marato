"""C2 Estudis, C3 Assistent de protocol, C4 Participants i planificació."""
from __future__ import annotations

from fastapi import APIRouter, Body, Depends
from pydantic import BaseModel

from backend.db import repo
from backend.db.connection import transaction
from backend.engine.protocol_checks import check_protocol

from .. import planning, services
from ..deps import ApiError, coord_only, get_conn, not_found

router = APIRouter(dependencies=[Depends(coord_only)])


def _study(conn, study_id: str) -> dict:
    s = repo.get_study(conn, study_id)
    if not s:
        raise not_found("l'estudi", study_id)
    return s


# ------------------------------------------------------------------ C2
class StudyIn(BaseModel):
    id: str
    name: str
    sponsor: str | None = None


@router.get("/studies")
def list_studies(conn=Depends(get_conn)):
    return {"items": repo.list_studies(conn)}


@router.post("/studies", status_code=201)
def create_study(body: StudyIn, conn=Depends(get_conn)):
    if repo.get_study(conn, body.id):
        raise ApiError(409, "study_exists", f"Ja existeix l'estudi {body.id}.")
    with transaction(conn):
        return repo.create_study(conn, body.id, body.name, body.sponsor)


@router.get("/studies/{study_id}")
def get_study(study_id: str, conn=Depends(get_conn)):
    return _study(conn, study_id)


# ------------------------------------------------------------------ C3
@router.get("/studies/{study_id}/protocol")
def get_protocol(study_id: str, version: str | None = None, conn=Depends(get_conn)):
    _study(conn, study_id)
    p = repo.get_protocol(conn, study_id, version)
    if not p:
        raise not_found("el protocol", f"{study_id} {version or '(publicat)'}")
    return p


@router.get("/resource-groups")
def resource_groups(conn=Depends(get_conn)):
    return {"items": repo.resource_groups(conn)}


@router.post("/studies/{study_id}/protocol/drafts")
def save_draft(study_id: str, protocol: dict = Body(...), conn=Depends(get_conn)):
    _study(conn, study_id)
    return repo.save_draft(conn, study_id, protocol)


def _validate(conn, study_id: str, protocol: dict) -> dict:
    checks = check_protocol(protocol, repo.resource_groups(conn))
    # La ruta de prova la farà el motor; de moment no es calcula.
    if not any(c["level"] == "error" for c in checks):
        checks.append({"level": "warning", "code": "test_route_pending",
                       "text": "La ruta de prova encara no es calcula (motor pendent).", "refs": []})
    return {"ok": not any(c["level"] == "error" for c in checks), "checks": checks, "test_route": None}


@router.post("/studies/{study_id}/protocol/validate")
def validate_protocol(study_id: str, protocol: dict = Body(...), conn=Depends(get_conn)):
    _study(conn, study_id)
    return _validate(conn, study_id, protocol)


class PublishIn(BaseModel):
    version: str


@router.post("/studies/{study_id}/protocol/publish")
def publish_protocol(study_id: str, body: PublishIn, conn=Depends(get_conn)):
    _study(conn, study_id)
    if body.version == "draft":
        raise ApiError(400, "invalid_version", "La versió no pot ser «draft».")
    if repo.get_protocol(conn, study_id, body.version):
        raise ApiError(409, "version_exists", f"La versió {body.version} ja existeix.")
    draft = repo.get_protocol(conn, study_id, "draft")
    if not draft:
        raise ApiError(409, "no_draft", "No hi ha cap esborrany per publicar.")
    result = _validate(conn, study_id, draft)
    if not result["ok"]:
        raise ApiError(409, "protocol_invalid", "L'esborrany té errors; no es pot publicar.", result["checks"])
    with transaction(conn):
        out = repo.publish_protocol(conn, study_id, body.version, draft)
        repo.insert_changelog(conn, {
            "at": services.now(conn), "actor": "coord", "role": "coord",
            "entity": {"type": "protocol", "id": f"{study_id}@{body.version}"}, "before": None,
            "after": {"version": body.version}, "reason": "Publicació de protocol", "validation": "approved"})
    return out


# ------------------------------------------------------------------ C4
@router.get("/studies/{study_id}/participants")
def list_participants(study_id: str, conn=Depends(get_conn)):
    _study(conn, study_id)
    return {"study_id": study_id, "items": repo.list_participants(conn, study_id)}


class AvailabilityIn(BaseModel):
    weekday: int
    start: str
    end: str


class ParticipantIn(BaseModel):
    id: str
    d0_preferred: str | None = None
    d0_min: str | None = None
    d0_max: str | None = None
    max_active_min_day: int | None = None
    needs_companion_nps: bool = False
    attributes: dict = {}
    preference: str | None = None
    availability: list[AvailabilityIn] = []


@router.post("/studies/{study_id}/participants", status_code=201)
def create_participant(study_id: str, body: ParticipantIn, conn=Depends(get_conn)):
    _study(conn, study_id)
    if repo.get_participant_record(conn, body.id):
        raise ApiError(409, "participant_exists", f"Ja existeix el participant {body.id}.")
    with transaction(conn):
        repo.insert_participant(conn, {**body.model_dump(), "study_id": study_id, "status": "screening"})
        repo.insert_changelog(conn, {
            "at": services.now(conn), "actor": "coord", "role": "coord", "participant_id": body.id,
            "entity": {"type": "participant", "id": body.id}, "before": None, "after": {"status": "screening"},
            "reason": "Alta de participant", "validation": "approved"})
    return repo.get_participant_record(conn, body.id)


class PlanIn(BaseModel):
    participant_ids: list[str] = []


@router.post("/studies/{study_id}/plan")
def plan(study_id: str, body: PlanIn = PlanIn(), conn=Depends(get_conn)):
    _study(conn, study_id)
    ids = body.participant_ids or repo.participant_ids(conn, study_id)
    reason = {"type": "initial_plan", "id": None,
              "text": f"Planificació conjunta de selecció i basal ({len(ids)} participants)"}
    core = planning.propose(conn, reason, scenario_key="base", participant_ids=ids, study_id=study_id)
    with transaction(conn):
        return services.create_proposal(conn, reason, core)
