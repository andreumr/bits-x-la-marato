"""Comprovacions prèvies (E08 calendari sense actualitzar, E09 capacitat): abans del motor, sense CP-SAT."""
import copy
import time

import pytest
from fastapi.testclient import TestClient

from backend.api import planning
from backend.db.connection import connect
from backend.db.seed import reset
from backend.db.state import load_state
from backend.engine import incidents, prechecks, solver
from backend.engine.solver import _Planner, propose

PLAN = {"type": "initial_plan", "id": None, "text": "plan"}
COORD = {"X-Role": "coord"}


@pytest.fixture(scope="module")
def base_state(tmp_path_factory):
    path = tmp_path_factory.mktemp("p") / "p.db"
    reset(path)
    conn = connect(path)
    state = load_state(conn)
    conn.close()
    return state


@pytest.fixture
def state(base_state):
    return copy.deepcopy(base_state)


def check(state):
    pids = [p["id"] for p in state["participants"]]
    return prechecks.check(_Planner(state, pids))


def cut_calendar(state, resource_id, after):
    state["catalog"]["calendar_slots"] = [s for s in state["catalog"]["calendar_slots"]
                                          if not (s["resource_id"] == resource_id and s["date"] > after)]


def pet_only_two_days_in_february(state):
    days = sorted({s["date"] for s in state["catalog"]["calendar_slots"]
                   if s["resource_id"] == "PET01" and s["status"] == "FREE" and s["date"] < "2027-03-01"})
    for d in days[2:]:
        incidents.block_resources(state, {"PET01", "PET_SALA"}, d, d, None, None)


# ------------------------------------------------------------------ les dades de la demo passen
def test_demo_data_passes(state):
    assert check(state) is None


# ------------------------------------------------------------------ E09 · capacitat
def test_capacity_shortage_is_detected(state):
    pet_only_two_days_in_february(state)
    r = check(state)
    assert r and r["check"]["kind"] == "capacity" and r["check"]["group"] == "PET"
    assert r["check"]["demand_min"] > r["check"]["capacity_min"] > 0
    assert r["blocking"]["resources"] == ["PET01"]
    assert "R02-window-S" in r["blocking"]["rules"]
    assert r["affected"] and set(r["affected"]) <= {p["id"] for p in state["participants"]}
    assert "No hi ha prou capacitat d'Equip PET" in r["cause"] and "només hi ha 4 h lliures" in r["cause"]
    assert r["suggestions"]


def test_e06_is_caught_before_the_engine(state):
    incidents.apply_incident(state, {"type": "BLOCK_GROUP", "target_id": "PET", "date_from": "2027-02-01",
                                     "date_to": "2027-03-31", "start": "08:00", "end": "14:00"})
    r = check(state)
    assert r["check"]["kind"] == "capacity" and r["check"]["capacity_min"] == 0
    assert "no hi ha cap franja lliure" in r["cause"]
    assert len(r["affected"]) == 10


def test_appointments_that_stay_reduce_capacity(state):
    """Les cites que no es replanifiquen ocupen capacitat: si omplen el PET, els altres no hi caben."""
    days = sorted({s["date"] for s in state["catalog"]["calendar_slots"]
                   if s["resource_id"] == "PET01" and s["status"] == "FREE" and "2027-02-01" <= s["date"] < "2027-03-20"})
    pids = [p["id"] for p in state["participants"]]
    for n, d in enumerate(days):  # una cita de P010 que omple cada dia de PET
        state["appointments"].append({"id": f"X{n}", "participant_id": "P010", "visit_id": "S", "activity_id": "A06",
                                      "date": d, "start": "07:00", "end": "21:00", "status": "confirmed",
                                      "resource_ids": ["PET01"], "provisional": False})
    planner = _Planner(state, [p for p in pids if p != "P010"])
    r = prechecks.check(planner)
    assert r and r["check"]["kind"] == "capacity" and r["check"]["capacity_min"] == 0


# ------------------------------------------------------------------ E08 · calendari sense actualitzar (només avís)
def warnings(state):
    pids = [p["id"] for p in state["participants"]]
    return prechecks.warnings(_Planner(state, pids))


def test_demo_data_has_no_warnings(state):
    assert warnings(state) == []


def test_outdated_calendar_is_a_warning_not_a_block(state):
    cut_calendar(state, "NPS01", "2027-02-09")
    assert check(state) is None  # no bloqueja
    [w] = warnings(state)
    assert w["kind"] == "calendar_outdated" and w["resource_ids"] == ["NPS01"]
    assert w["loaded_until"] == "2027-02-09" and w["needed_until"] > "2027-02-09"
    assert w["section"] == "neuropsicologia" and len(w["participant_ids"]) == 10
    assert "només té la disponibilitat carregada fins al 9 de febrer" in w["cause"]


def test_one_warning_per_resource(state):
    cut_calendar(state, "NPS01", "2027-02-09")
    cut_calendar(state, "RM01", "2000-01-01")
    ws = warnings(state)
    assert [w["resource_ids"] for w in ws] == [["NPS01"], ["RM01"]]
    assert "no té cap franja carregada" in ws[1]["cause"]


def test_calendar_only_matters_within_the_planning_period(state):
    cut_calendar(state, "NPS01", "2027-06-30")  # molt després del que cal per a selecció i basal
    assert warnings(state) == []


def test_blocked_days_are_not_an_outdated_calendar(state):
    """Una incidència deixa les franges com a ocupades: no és un calendari sense carregar."""
    incidents.block_resources(state, {"NPS01"}, "2027-02-01", "2027-12-31", None, None)
    assert warnings(state) == []


def test_propose_plans_and_returns_the_warning(state):
    cut_calendar(state, "NPS01", "2027-02-09")
    core = propose(state, PLAN, participant_ids=["P001"], time_limit_s=10)
    assert core["feasible"] is True and core["alternatives"]
    assert [w["resource_ids"] for w in core["warnings"]] == [["NPS01"]]


def test_api_warning_becomes_info_alert(tmp_path, monkeypatch):
    """L'avís és una alerta informativa sense proposta; no es duplica i es tanca sola quan es carrega el calendari."""
    db = tmp_path / "api.db"
    monkeypatch.setenv("ASSAIGHUB_DB", str(db))
    monkeypatch.setattr(planning, "SCENARIOS", tmp_path / "scenarios")
    reset(db)
    conn = connect(db)
    conn.execute("DELETE FROM calendar_slots WHERE resource_id = 'NPS01' AND date > '2027-02-09'")
    conn.close()
    warning = {"kind": "calendar_outdated", "title": "Disponibilitat sense actualitzar: Neuropsicologia 1",
               "cause": "NPS01 …", "resource_ids": ["NPS01"], "participant_ids": ["P001"],
               "section": "neuropsicologia", "loaded_until": "2027-02-09", "needed_until": "2027-02-20"}
    monkeypatch.setattr(solver, "propose", lambda state, reason, **kw: {
        "feasible": False, "alternatives": [], "warnings": [warning],
        "infeasibility": {"cause": "x", "blocking": {"resources": [], "rules": []}, "affected": [], "suggestions": []}})
    from backend.api.main import app
    with TestClient(app) as c:
        info = lambda h=COORD: [a for a in c.get("/alerts?status=open", headers=h).json()["items"]  # noqa: E731
                                if a.get("kind") == "calendar_outdated"]
        c.post("/studies/NEURO-RUTA-02/plan", headers=COORD, json={})
        [a] = info()
        assert a["type"] == "info" and a["proposal_id"] is None and a["resource_ids"] == ["NPS01"]
        assert info({"X-Role": "section:neuropsicologia"}) == [a]  # la secció també la veu
        assert info({"X-Role": "section:imatge"}) == []

        c.post("/studies/NEURO-RUTA-02/plan", headers=COORD, json={})
        assert len(info()) == 1  # no es duplica

        # la secció carrega la disponibilitat fins al dia que calia → l'avís es tanca sol
        slots = [{"start": "09:00", "end": "14:00", "status": "FREE"}]
        r = c.put("/resources/NPS01/slots", headers={"X-Role": "section:neuropsicologia"},
                  json={"date": "2027-02-22", "slots": slots})
        assert r.json()["saved"] is True
        assert info() == []


# ------------------------------------------------------------------ dins del pipeline
def test_propose_stops_before_the_engine(state):
    pet_only_two_days_in_february(state)
    t = time.time()
    core = propose(state, PLAN, time_limit_s=45)
    assert time.time() - t < 3  # no s'ha executat CP-SAT
    assert core["feasible"] is False and core["alternatives"] == []
    assert core["infeasibility"]["check"]["kind"] == "capacity"


def test_api_capacity_block_creates_infeasible_proposal_and_critical_alert(tmp_path, monkeypatch):
    db = tmp_path / "api.db"
    monkeypatch.setenv("ASSAIGHUB_DB", str(db))
    monkeypatch.setattr(planning, "SCENARIOS", tmp_path / "scenarios")
    reset(db)
    conn = connect(db)  # el PET només té 2 dies lliures abans de març
    days = [r[0] for r in conn.execute("SELECT DISTINCT date FROM calendar_slots WHERE resource_id = 'PET01' "
                                       "AND status = 'FREE' AND date < '2027-03-01' ORDER BY date")]
    conn.execute(f"UPDATE calendar_slots SET status = 'BUSY' WHERE resource_id IN ('PET01', 'PET_SALA') "
                 f"AND date IN ({','.join('?' * len(days[2:]))})", days[2:])
    conn.close()
    from backend.api.main import app
    with TestClient(app) as c:
        t = time.time()
        p = c.post("/studies/NEURO-RUTA-02/plan", headers=COORD, json={}).json()
        assert time.time() - t < 5  # sense motor
        assert p["feasible"] is False and p["status"] == "pending"
        assert p["infeasibility"]["check"]["kind"] == "capacity"
        alerts = c.get("/alerts?status=open", headers=COORD).json()["items"]
        a = next(a for a in alerts if a["proposal_id"] == p["id"])
        assert a["type"] == "critical" and a["resource_ids"] == ["PET01"]
        assert a["cause"] == p["infeasibility"]["cause"]
        # la secció d'imatge la veu (afecta un recurs seu)
        mine = c.get("/alerts?status=open", headers={"X-Role": "section:imatge"}).json()["items"]
        assert any(x["id"] == a["id"] for x in mine)


# ------------------------------------------------------------------ protocol contradictori (àncora fora de la finestra)
def test_anchor_visit_window_must_include_day_zero(state):
    import copy as _copy

    from backend.engine.protocol_checks import check_protocol
    proto = state["protocols"]["NEURO-RUTA-02"]
    groups = [{"id": g["id"], "resources": ["x"]} for g in state["catalog"]["resource_groups"]]
    assert not [c for c in check_protocol(proto, groups) if c["code"] == "anchor_window"]
    bad = _copy.deepcopy(proto)
    next(v for v in bad["visits"] if v["id"] == "B")["window"] = [2, 6]
    for r in bad["rules"]:
        if r["type"] == "window" and r["visit"] == "B":
            r["min"], r["max"] = 2, 6
    found = [c for c in check_protocol(bad, groups) if c["code"] == "anchor_window"]
    assert found and found[0]["level"] == "error" and "no inclou el dia 0" in found[0]["text"]

    state = _copy.deepcopy(state)
    state["protocols"]["NEURO-RUTA-02"] = bad
    inf = prechecks.check(_Planner(state, ["P001"]))
    assert inf["check"]["kind"] == "anchor_window" and "contradictori" in inf["cause"]
    assert "disponibilitat" not in inf["cause"] and inf["affected"] == ["P001"]  # els que es planifiquen ara
