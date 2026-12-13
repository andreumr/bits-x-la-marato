"""Pont entre la API i el motor.

Ordre per obtenir una proposta:
  0. amb ASSAIGHUB_PRECALC=1 (demo), el resultat precalculat de data/scenarios/<clau>.json si n'hi ha;
  1. el motor (backend.engine.solver.propose);
  2. si el motor encara no està fet, un resultat precalculat de data/scenarios/<clau>.json (pla B);
  3. si no n'hi ha, error 501 engine_unavailable.
"""
from __future__ import annotations

import json
import os

from backend.db.connection import ROOT
from backend.db.state import copy_state, load_state
from backend.engine import solver, validator

from .deps import ApiError

SCENARIOS = ROOT / "data" / "scenarios"


class EngineUnavailable(ApiError):
    def __init__(self):
        super().__init__(501, "engine_unavailable",
                         "El motor de planificació encara no està disponible i no hi ha cap resultat precalculat "
                         "per a aquest cas.")


def _scenario(key: str | None) -> dict | None:
    path = SCENARIOS / f"{key}.json" if key else None
    if not path or not path.exists():
        return None
    data = json.loads(path.read_text(encoding="utf-8"))
    return {k: data[k] for k in ("feasible", "alternatives", "infeasibility", "notice") if k in data}


def stale(conn, diff: list[dict]) -> str | None:
    """Per què un diff ja no es pot aplicar a l'agenda actual (o None si encara es pot): una cita que vol moure o
    anul·lar ha canviat, o una que vol crear ja existeix (tornar a planificar el mateix duplicaria cites)."""
    from backend.db import repo
    have = {(a["participant_id"], a["visit_id"], a["activity_id"])
            for a in repo.list_appointments(conn, enrich=False) if a["status"] != "cancelled"}
    for d in diff:
        if d["action"] == "create" and (d["participant_id"], d["visit_id"], d["activity_id"]) in have:
            return (f"{d['participant_id']} ja té {d['activity_id']} a la visita {d['visit_id']}: "
                    f"ja s'ha planificat amb una altra proposta.")
        if d["action"] in ("move", "cancel"):
            a = repo.get_appointment(conn, d["appointment_id"], enrich=False)
            if not a or (a["date"], a["start"]) != (d["before"]["date"], d["before"]["start"]):
                return f"La cita {d['appointment_id']} ha canviat des que es va fer la proposta."
    return None


def _fresh(conn, core: dict) -> bool:
    """Un precalculat només val si encara es pot aplicar tal qual (vegeu stale)."""
    return not any(stale(conn, alt.get("diff", [])) for alt in core.get("alternatives", []))


INACTIVE = ("not_eligible", "finished", "withdrawn")


def _same_people(conn, core: dict, participant_ids: list[str] | None) -> bool:
    """Un precalculat només val per a la mateixa gent: no toca ningú inactiu (p. ex. que ha retirat el
    consentiment després de calcular-lo) i, en una planificació inicial, planifica exactament qui s'ha demanat."""
    from backend.db import repo
    status = {p["id"]: p["status"] for p in repo.participant_records(conn)}
    planned = {a["participant_id"] for a in repo.list_appointments(conn, enrich=False) if a["status"] != "cancelled"}
    for alt in core.get("alternatives", []):
        touched = {d["participant_id"] for d in alt.get("diff", [])}
        if any(status.get(p) in INACTIVE or p not in status for p in touched):
            return False
        created = {d["participant_id"] for d in alt.get("diff", []) if d["action"] == "create"}
        if participant_ids and created != set(participant_ids):
            return False
        if not participant_ids and created - planned:
            return False  # una replanificació no planifica qui encara no té cites
    return True


def _answers(conn, core: dict, request: dict | None) -> bool:
    """Un precalculat d'una sol·licitud només val si treu la cita del dia on és ara (com exigeix el motor)."""
    if not request:
        return True
    from backend.db import repo
    a = repo.get_appointment(conn, request["appointment_id"], enrich=False)
    return bool(a) and all(solver._answers_request(alt.get("diff", []), a["id"], a["date"])
                           for alt in core.get("alternatives", []))


def propose(conn, reason: dict, scenario_key: str | None = None, participant_ids: list[str] | None = None,
            incident: dict | None = None, slot_change: dict | None = None, request: dict | None = None,
            move_others: bool = True, progress=None) -> dict:
    """Nucli de la proposta: {feasible, alternatives, infeasibility, warnings[, notice]}.

    L'estat és sempre el de tots els estudis: els recursos són compartits, i les cites de qui no es planifica ara
    els ocupen. participant_ids pot barrejar estudis (None = tots els participants actius)."""
    if (os.environ.get("ASSAIGHUB_PRECALC") == "1" and (core := _scenario(scenario_key)) and _fresh(conn, core)
            and _same_people(conn, core, participant_ids) and _answers(conn, core, request)):
        return core  # demo: resultat precalculat (make precalc), si encara quadra amb les cites actuals
    state = copy_state(load_state(conn))
    try:
        core = solver.propose(state, reason, participant_ids=participant_ids, incident=incident,
                              slot_change=slot_change, request=request, move_others=move_others,
                              progress=progress)
    except NotImplementedError:
        core = _scenario(scenario_key)
    if core is None:
        raise EngineUnavailable()
    core.setdefault("infeasibility", None)
    core.setdefault("alternatives", [])
    core.setdefault("warnings", [])  # avisos que no aturen la planificació (E08)
    return core


def apply_diff_to_state(state: dict, diff: list[dict]) -> dict:
    """Estat resultant d'aplicar un diff (per validar abans de desar)."""
    state = copy_state(state)
    by_id = {a["id"]: a for a in state["appointments"]}
    for n, d in enumerate(diff):
        if d["action"] == "create":
            state["appointments"].append({
                "id": d.get("appointment_id") or f"NEW{n}", "participant_id": d["participant_id"],
                "visit_id": d.get("visit_id"), "activity_id": d["activity_id"], **_slot(d["after"]),
                "status": "proposed", "provisional": bool(d["after"].get("provisional")), "proposal_id": None})
        elif d["appointment_id"] in by_id:
            a = by_id[d["appointment_id"]]
            if d["action"] == "move":
                a.update(_slot(d["after"]))
            elif d["action"] == "cancel":
                a["status"] = "cancelled"
    return state


def _slot(s: dict) -> dict:
    return {"date": s["date"], "start": s["start"], "end": s["end"], "resource_ids": s["resource_ids"]}


def violations(conn, diff: list[dict]) -> list[dict] | None:
    """Infraccions que la proposta afegeix a l'agenda actual (les que ja hi havia no compten),
    o None si el validador encara no està fet."""
    try:
        state = load_state(conn)
        before = {validator.violation_key(v) for v in validator.validate(state)}
        after = validator.validate(apply_diff_to_state(state, diff))
    except NotImplementedError:
        return None
    return [v for v in after if validator.violation_key(v) not in before]
