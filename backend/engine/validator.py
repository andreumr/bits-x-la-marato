"""Validador independent: comprova una agenda regla a regla. Pendent.

No comparteix codi amb el solver, perquè serveixi de comprovació real.
"""
from __future__ import annotations


def validate(catalog: dict, protocol: dict, participants: list[dict],
             appointments: list[dict]) -> list[dict]:
    """Retorna la llista d'infraccions: [{"rule": "R04", "appointment": "AP002", "text": "..."}].

    Una llista buida vol dir que l'agenda és vàlida.
    """
    raise NotImplementedError
