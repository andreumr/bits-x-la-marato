"""Dependències comunes de les rutes: connexió, rol (X-Role) i errors amb la forma del contracte."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Iterator

from fastapi import Depends, Header

from backend.db import repo
from backend.db.connection import connect


class ApiError(Exception):
    """Es converteix en {"error": {"code", "message"}} amb el codi HTTP indicat (main.py)."""

    def __init__(self, status: int, code: str, message: str, details=None):
        super().__init__(message)
        self.status, self.code, self.message, self.details = status, code, message, details


def not_found(what: str, id_: str) -> ApiError:
    return ApiError(404, "not_found", f"No existeix {what} {id_}.")


def get_conn() -> Iterator:
    conn = connect()
    try:
        yield conn
    finally:
        conn.close()


@dataclass(frozen=True)
class Role:
    kind: str            # coord | section | participant
    id: str | None = None

    @property
    def header(self) -> str:
        return self.kind if self.id is None else f"{self.kind}:{self.id}"


def get_role(x_role: str | None = Header(default=None, alias="X-Role"), conn=Depends(get_conn)) -> Role:
    if not x_role:
        raise ApiError(403, "role_missing", "Falta la capçalera X-Role.")
    kind, _, ident = x_role.partition(":")
    if kind == "coord" and not ident:
        return Role("coord")
    if kind == "section" and ident and repo.resources(conn, ident):
        return Role("section", ident)
    if kind == "participant" and ident and repo.get_participant_record(conn, ident):
        return Role("participant", ident)
    raise ApiError(403, "role_invalid", f"Rol desconegut: {x_role}.")


def require(*kinds: str):
    """Dependència que només deixa passar els rols indicats."""
    def check(role: Role = Depends(get_role)) -> Role:
        if role.kind not in kinds:
            raise ApiError(403, "forbidden", "Aquest rol no pot fer aquesta acció.")
        return role
    return check


coord_only = require("coord")
