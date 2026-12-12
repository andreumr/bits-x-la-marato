"""C7 Propostes."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from backend.db import repo

from .. import services
from ..deps import coord_only, get_conn, not_found

router = APIRouter(dependencies=[Depends(coord_only)])


@router.get("/proposals")
def list_proposals(status: str | None = None, conn=Depends(get_conn)):
    return {"items": repo.list_proposals(conn, status)}


@router.get("/proposals/{proposal_id}")
def get_proposal(proposal_id: str, conn=Depends(get_conn)):
    p = repo.get_proposal(conn, proposal_id)
    if not p:
        raise not_found("la proposta", proposal_id)
    return p


class ApproveIn(BaseModel):
    profile: str


@router.post("/proposals/{proposal_id}/approve")
def approve(proposal_id: str, body: ApproveIn, conn=Depends(get_conn)):
    return services.approve(conn, proposal_id, body.profile, actor="coord")


class RejectIn(BaseModel):
    reason: str


@router.post("/proposals/{proposal_id}/reject")
def reject(proposal_id: str, body: RejectIn, conn=Depends(get_conn)):
    return services.reject(conn, proposal_id, body.reason, actor="coord")
