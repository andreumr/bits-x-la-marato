"""Foto de l'estat per al motor.

El motor no toca la base de dades: rep aquest dict, treballa sobre una còpia i retorna una proposta.
La forma és la mateixa que data/generated/*.json, amb dues diferències:
  - catalog.calendar_slots només té FREE i BUSY (les reserves surten d'appointments);
  - hi ha "today", "protocols" (per estudi) i el D0 real de cada participant ("d0").
"""
from __future__ import annotations

import copy
import sqlite3

from . import repo


def load_state(conn: sqlite3.Connection, study_id: str | None = None) -> dict:
    s = repo.settings(conn)
    protocols = {p["study_id"]: p for p in (repo.get_protocol(conn, sid) for sid in repo.study_ids(conn)) if p}
    participants = repo.participant_records(conn, study_id)
    pids = {p["id"] for p in participants}
    appointments = [a for a in repo.list_appointments(conn, include_cancelled=True, enrich=False)
                    if a["participant_id"] in pids]
    return {
        "today": s["today"],
        "catalog": {
            "resource_groups": repo.resource_groups(conn, with_resources=False),
            "resources": repo.resources(conn),
            "calendar_slots": repo.calendar_slots(conn),
            "closures": repo.closures(conn),
            "post_buffer_min": s["post_buffer_min"],
            "building_transfer_min": s["building_transfer_min"],
            "timezone": s["timezone"],
            "planning_start": s["planning_start"],
        },
        "protocols": protocols if study_id is None else {study_id: protocols[study_id]},
        "participants": participants,
        "appointments": appointments,
    }


def copy_state(state: dict) -> dict:
    """Còpia independent, per aplicar-hi una incidència sense tocar l'original."""
    return copy.deepcopy(state)
