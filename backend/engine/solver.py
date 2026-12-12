"""Motor de planificació conjunta (OR-Tools CP-SAT). Pendent.

Entrada: catalog.json, protocol JSON, participants.json, operations.json.
Sortida: una proposta amb la forma de frontend/public/mock/proposal_E01.json.
"""
from __future__ import annotations


def plan(catalog: dict, protocol: dict, participants: list[dict], operations: dict,
         profile: str = "earliest", time_limit_s: int = 60) -> dict:
    """Planifica tots els participants alhora i retorna una proposta."""
    raise NotImplementedError
