"""Motor de planificació conjunta (OR-Tools CP-SAT). Pendent.

La API només crida propose(). Entrada: l'estat de backend.db.state.load_state() (ja amb la incidència
o el canvi de franges aplicats, si n'hi ha, sobre una còpia). Sortida: el nucli d'una proposta
amb la forma de docs/contracte-api.md (sense id, created_at, reason, status ni resolved):

    {"feasible": True,
     "alternatives": [{"profile": "min_changes", "label": "Menys canvis", "recommended": True,
                       "metrics": {...}, "diff": [...]}],
     "infeasibility": None}
"""
from __future__ import annotations


def propose(state: dict, reason: dict, participant_ids: list[str] | None = None,
            incident: dict | None = None, slot_change: dict | None = None, time_limit_s: int = 60) -> dict:
    """Planifica (o replanifica) i retorna les alternatives dels 3 perfils, o la causa si no hi ha solució.

    reason: {"type": "initial_plan" | "incident" | "request" | "slot_change", "id": ..., "text": ...}
    participant_ids: a qui planificar (None = tots els de l'estat).
    incident / slot_change: el que ha provocat la replanificació, ja aplicat a state.
    """
    raise NotImplementedError
