"""Seguiment de les planificacions en segon pla (polling): vegeu backend/api/jobs.py."""
from __future__ import annotations

from fastapi import APIRouter, Depends

from .. import jobs
from ..deps import ApiError, coord_only, not_found

router = APIRouter(dependencies=[Depends(coord_only)])


@router.get("/jobs")
def list_jobs(status: str | None = None):
    """Per reprendre la pantalla si es recarrega: GET /jobs?status=running. Sense la proposta, per no pesar."""
    return {"items": [{k: v for k, v in j.snapshot().items() if k != "proposal"} for j in jobs.all_jobs(status)]}


@router.get("/jobs/{job_id}")
def get_job(job_id: str):
    job = jobs.get(job_id)
    if not job:
        raise not_found("la feina", job_id)
    return job.snapshot()


@router.post("/jobs/{job_id}/stop")
def stop_job(job_id: str):
    """Acaba amb la millor agenda que tingui el motor (mai sense cap). Si encara és a la cua, no comença."""
    job = jobs.get(job_id)
    if not job:
        raise not_found("la feina", job_id)
    if job.done.is_set():
        raise ApiError(409, "job_finished", "Aquesta planificació ja ha acabat.")
    job.stop()
    return job.snapshot()
