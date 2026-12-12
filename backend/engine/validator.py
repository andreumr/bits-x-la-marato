"""Validador independent: comprova una agenda regla a regla. Pendent.

No comparteix codi amb el solver, perquè serveixi de comprovació real.
La API el crida abans d'aplicar una proposta validada, amb l'estat on ja s'ha aplicat el diff.
"""
from __future__ import annotations


def validate(state: dict) -> list[dict]:
    """Comprova les cites de state["appointments"] (les no cancel·lades) amb totes les regles.

    Retorna la llista d'infraccions: [{"rule": "R04-results", "appointment_id": "AP002", "text": "..."}].
    Una llista buida vol dir que l'agenda és vàlida.
    """
    raise NotImplementedError
