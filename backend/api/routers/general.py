"""Meta i demo, C1 alertes, C8 historial, notificacions."""
from __future__ import annotations

from fastapi import APIRouter, Depends

from backend.db import repo
from backend.db.seed import reset_in_place

from ..deps import ApiError, Role, coord_only, get_conn, get_role, require

router = APIRouter()


@router.get("/health")
def health():
    return {"status": "ok"}


@router.get("/meta")
def meta(conn=Depends(get_conn)):
    """Sense X-Role: el selector de rol el necessita abans de triar-ne cap."""
    sections = sorted({r["section"] for r in repo.resources(conn) if r["section"]})
    return {
        "today": repo.today(conn),
        "roles": [{"id": "coord", "label": "Coordinació"}]
        + [{"id": f"section:{s}", "label": f"Secció · {s.capitalize()}"} for s in sections]
        + [{"id": f"participant:{pid}", "label": f"Participant · {pid}"} for pid in repo.participant_ids(conn)],
    }


@router.post("/demo/reset", dependencies=[Depends(coord_only)])
def demo_reset(conn=Depends(get_conn)):
    reset_in_place(conn)
    return {"ok": True}


@router.get("/alerts")
def alerts(status: str | None = None, role: Role = Depends(require("coord", "section")), conn=Depends(get_conn)):
    return {"items": repo.list_alerts(conn, status, role.id if role.kind == "section" else None)}


@router.get("/changelog", dependencies=[Depends(coord_only)])
def changelog(study: str | None = None, participant: str | None = None, resource: str | None = None,
              actor: str | None = None, entity: str | None = None, conn=Depends(get_conn)):
    items = repo.list_changelog(conn, entity_type=entity, actor=actor, participant_id=participant,
                                resource_id=resource)
    if study:
        pids = set(repo.participant_ids(conn, study))
        items = [e for e in items if e.get("participant_id") in pids or e["entity"]["id"].startswith(study)]
    return {"items": items}


@router.get("/notifications")
def notifications(to: str | None = None, role: Role = Depends(get_role), conn=Depends(get_conn)):
    """Cada rol veu les seves; coordinació pot veure les de qualsevol (bandeja de la demo)."""
    own = {"coord": "coord", "section": role.header, "participant": role.id}[role.kind]
    if role.kind != "coord":
        if to and to != own:
            raise ApiError(403, "forbidden", "Només pots veure les teves notificacions.")
        to = own
    return {"items": repo.list_notifications(conn, to)}
