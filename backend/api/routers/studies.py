"""C2 Estudis, C3 Assistent de protocol, C4 Participants i planificació."""
from __future__ import annotations

from fastapi import APIRouter, Body, Depends, Query
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from backend.db import repo
from backend.db.connection import transaction
from backend.engine.protocol_checks import check_protocol

from .. import jobs, planning, services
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
    """`id` és el codi dins de l'estudi (P001…): cada estudi té els seus. L'id global és sempre
    «ESTUDI-codi»; la resposta porta `id` (global, per a la resta de crides) i `code`."""
    _study(conn, study_id)
    code = body.id.strip()
    if not code:
        raise ApiError(400, "invalid_code", "Cal un codi de participant.")
    if any(p["code"] == code for p in repo.participant_records(conn, study_id)):
        raise ApiError(409, "participant_exists", f"Aquest estudi ja té un participant {code}.")
    pid = repo.new_participant_id(conn, study_id, code)
    if repo.get_participant_record(conn, pid):
        raise ApiError(409, "participant_exists", f"Ja existeix el participant {pid}.")
    with transaction(conn):
        repo.insert_participant(conn, {**body.model_dump(), "id": pid, "study_id": study_id, "status": "screening"})
        repo.insert_changelog(conn, {
            "at": services.now(conn), "actor": "coord", "role": "coord", "participant_id": pid,
            "entity": {"type": "participant", "id": pid}, "before": None, "after": {"status": "screening"},
            "reason": "Alta de participant", "validation": "approved"})
    return repo.get_participant_record(conn, pid)


class PlanIn(BaseModel):
    participant_ids: list[str] = []
    move_others: bool = True  # si no hi cap, provar-ho movent el mínim de cites d'altres participants


class MultiPlanIn(PlanIn):
    study_ids: list[str] = []  # buit = tots els estudis amb protocol publicat


INACTIVE = ("not_eligible", "finished", "withdrawn")


def _plan(conn, study_ids: list[str], participant_ids: list[str], move_others: bool, run_async: bool = False):
    """Planificació conjunta (selecció i basal) dels participants d'un o diversos estudis.

    Tots en un sol model, cadascun amb el protocol del seu estudi; els recursos són compartits i les cites dels
    participants que no es planifiquen ara (d'aquests o d'altres estudis) els ocupen."""
    for sid in study_ids:
        _study(conn, sid)
        if not repo.get_protocol(conn, sid):
            raise ApiError(409, "no_protocol", f"L'estudi {sid} encara no té cap protocol publicat.")
    records = {p["id"]: p for p in repo.participant_records(conn)}
    if participant_ids:
        wrong = [p for p in participant_ids if p not in records or records[p]["study_id"] not in study_ids]
        if wrong:
            raise ApiError(400, "invalid_participants",
                           f"Aquests participants no són dels estudis indicats: {', '.join(wrong)}.", {"ids": wrong})
        ids = [p for p in participant_ids if records[p]["status"] not in INACTIVE]  # retirats, no elegibles o acabats: mai
    else:
        ids = [p for p, r in records.items() if r["study_id"] in study_ids and r["status"] not in INACTIVE]
    if not ids:
        raise ApiError(409, "no_participants", "No hi ha cap participant actiu per planificar.")
    names = ", ".join(study_ids)
    n = f"{len(ids)} participant" + ("s" if len(ids) != 1 else "")
    reason = {"type": "initial_plan", "id": "+".join(study_ids),
              "text": f"Planificació conjunta de selecció i basal: {names} ({n})"
              if len(study_ids) > 1 else f"Planificació conjunta de selecció i basal ({n})"}
    key = "plan_" + "+".join(sorted(study_ids))

    def work(c, progress=None) -> dict:
        core = planning.propose(c, reason, scenario_key=key, participant_ids=ids, move_others=move_others,
                                progress=progress)
        with transaction(c):
            return services.create_proposal(c, reason, core)

    if not run_async:
        return work(conn)
    # Les comprovacions d'aquí dalt ja han fallat (4xx) si calia; el motor va en segon pla i es consulta el progrés
    # a GET /jobs/{id}.
    job = jobs.start("plan", reason["text"], work)
    return JSONResponse(status_code=202, content=job.snapshot())


@router.post("/studies/{study_id}/plan")
def plan(study_id: str, body: PlanIn = PlanIn(), run_async: bool = Query(False, alias="async"),
         conn=Depends(get_conn)):
    """Un estudi, respectant les cites que ja tenen els altres estudis. Amb ?async=true: 202 i un Job."""
    return _plan(conn, [study_id], body.participant_ids, body.move_others, run_async)


@router.post("/plan")
def plan_studies(body: MultiPlanIn = MultiPlanIn(), run_async: bool = Query(False, alias="async"),
                 conn=Depends(get_conn)):
    """Diversos estudis alhora (multi-estudi), en un sol model."""
    study_ids = body.study_ids or [sid for sid in repo.study_ids(conn) if repo.get_protocol(conn, sid)]
    return _plan(conn, sorted(set(study_ids)), body.participant_ids, body.move_others, run_async)
