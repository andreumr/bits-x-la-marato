"""Validador: una agenda válida de P001 (selección y basal) y una mutación por regla."""
import copy
from datetime import date, timedelta

import pytest

from backend.db.connection import connect
from backend.db.seed import reset
from backend.db.state import load_state
from backend.engine.validator import eval_condition, validate

# Agenda completa y válida de P001 (D0 = 2027-02-15), hecha a mano sobre las franjas libres reales.
# AP001 (A01, 1/2 09:00) y AP002 (A05, 2/2 09:00) ya existen en los datos.
GOLDEN = [
    ("G01", "S", "A03", "2027-02-01", "09:40", "10:10", ["INF01", "BOX01"]),
    ("G02", "S", "A02", "2027-02-01", "10:20", "11:05", ["NEU01", "CON01"]),
    ("G03", "S", "A06", "2027-02-03", "08:00", "10:00", ["PET01", "PET_SALA"]),
    ("G04", "S", "A04", "2027-02-03", "10:30", "11:45", ["NPS02", "NPSALA01"]),
    ("G05", "S", "A07", "2027-02-05", "08:00", "10:00", ["PET01", "PET_SALA"]),
    ("G06", "S", "A08", "2027-02-05", "10:15", "10:35", ["NEU02", "CON01"]),
    ("G07", "S", "A10", "2027-02-05", "10:45", "11:05", ["NEU02", "CON01"]),
    ("G08", "B", "A03", "2027-02-15", "08:00", "08:30", ["INF01", "BOX01"]),
    ("G09", "B", "A02", "2027-02-15", "08:35", "09:20", ["NEU01", "CON02"]),
    ("G10", "B", "A08", "2027-02-15", "09:30", "09:50", ["NEU01", "CON02"]),
    ("G11", "B", "A09", "2027-02-15", "09:55", "11:55", ["INF02", "CAD02"]),
    ("G12", "B", "A04", "2027-02-16", "09:00", "10:15", ["NPS02", "NPSALA01"]),
    ("G13", "B", "A10", "2027-02-16", "10:30", "10:50", ["NEU01", "CON02"]),
]


def appt(id_, visit, act, day, start, end, res, pid="P001", provisional=False):
    return {"id": id_, "participant_id": pid, "visit_id": visit, "activity_id": act, "date": day,
            "start": start, "end": end, "resource_ids": res, "status": "proposed",
            "provisional": provisional, "proposal_id": None}


@pytest.fixture(scope="module")
def base_state(tmp_path_factory):
    path = tmp_path_factory.mktemp("v") / "v.db"
    reset(path)
    conn = connect(path)
    state = load_state(conn)
    conn.close()
    return state


@pytest.fixture
def state(base_state):
    s = copy.deepcopy(base_state)
    s["appointments"] += [appt(*g) for g in GOLDEN]
    return s


def find(state, id_):
    return next(a for a in state["appointments"] if a["id"] == id_)


def codes(state):
    return {(v["rule"], v["code"]) for v in validate(state)}


# ------------------------------------------------------------------ casos base
def test_golden_agenda_is_valid(state):
    assert validate(state) == []


def test_initial_data_only_misses_activities(base_state):
    assert codes(base_state) == {("R11", "missing_activity")}


def test_cancelled_appointments_are_ignored(state):
    find(state, "G02")["status"] = "cancelled"
    assert codes(state) == {("R11", "missing_activity")}


# ------------------------------------------------------------------ reglas del protocolo
def test_order_a03_before_a02(state):
    find(state, "G01").update(start="10:40", end="11:10")
    find(state, "G02").update(start="09:40", end="10:25")
    assert ("R03-a03-a02", "order") in codes(state)


def test_a01_first(state):
    find(state, "G03").update(date="2027-01-29")  # PET antes del consentimiento
    assert ("R01", "order") in codes(state)


def test_a10_last(state):
    find(state, "G13").update(date="2027-02-16", start="08:00", end="08:20")
    assert ("R03-a10-last", "order") in codes(state)


def test_needs_result_with_e04_delay(state):
    state["result_delay_extra"] = [{"participant_id": "P001", "activity_id": "A05", "days": 3}]
    v = [x for x in validate(state) if x["code"] == "needs_result"]
    assert [(x["rule"], x["appointment_id"]) for x in v] == [("R04-results", "G06")]
    assert "2027-02-06 08:00" in v[0]["text"]


def test_pet_amyloid_and_tau_different_days(state):
    find(state, "G05").update(date="2027-02-03", start="12:00", end="14:00")
    assert ("R06-days", "day_relation") in codes(state)


def test_condition_tau(state):
    next(p for p in state["participants"] if p["id"] == "P001")["attributes"]["accepta_tau"] = False
    assert codes(state) == {("R06-condition", "condition")}


def test_condition_tau_not_required_when_false(state):
    next(p for p in state["participants"] if p["id"] == "P001")["attributes"]["accepta_tau"] = False
    state["appointments"] = [a for a in state["appointments"] if a["id"] != "G05"]
    assert validate(state) == []


def test_anchor_out_of_participant_range(state):
    find(state, "G11").update(date="2027-02-19")
    c = codes(state)
    assert ("R02-anchor", "anchor_range") in c and ("R02-window-B", "window") in c


def test_anchor_must_match_fixed_d0(state):
    next(p for p in state["participants"] if p["id"] == "P001")["d0"] = "2027-02-16"
    assert codes(state) == {("R02-anchor", "anchor_mismatch")}


def test_window_without_d0_uses_participant_range(base_state):
    s = copy.deepcopy(base_state)
    s["appointments"].append(appt("X1", "S", "A01", "2027-02-25", "09:00", "09:30", ["NEU01", "CON01"], pid="P002"))
    assert ("R02-window-S", "window") in codes(s)


# ------------------------------------------------------------------ reglas globales
def test_duration(state):
    find(state, "G02").update(end="11:00")
    assert codes(state) == {("ACT", "duration")}


def test_resources_one_per_group(state):
    find(state, "G02")["resource_ids"] = ["NEU01"]
    assert ("R07", "resources") in codes(state)


def test_resource_must_be_free_with_buffer(state):
    find(state, "G02").update(start="13:15", end="14:00")  # NEU01 acaba a les 14:00: no hi caben els 10 min
    assert codes(state) == {("R07", "resource_unavailable")}


def test_resource_overlap_between_participants(state):
    state["appointments"].append(appt("X1", "S", "A01", "2027-02-01", "10:30", "11:00", ["NEU01", "CON01"], pid="P002"))
    v = [x for x in validate(state) if x["code"] == "resource_overlap"]
    assert {x["resource_id"] for x in v} == {"NEU01", "CON01"}


def test_resource_buffer_between_participants(state):
    state["appointments"].append(appt("X1", "S", "A01", "2027-02-01", "11:10", "11:40", ["NEU01", "CON01"], pid="P002"))
    assert ("R07", "resource_overlap") in codes(state)  # G02 acaba a les 11:05 + 10 min


def test_participant_overlap(state):
    find(state, "G02").update(start="10:00", end="10:45")
    assert ("R08", "participant_overlap") in codes(state)


def test_rest_after_a04(state):
    find(state, "G13").update(start="10:20", end="10:40")  # A04 acaba 10:15 i té 15 min de descans
    v = [x for x in validate(state) if x["code"] == "transfer_rest"]
    assert len(v) == 1 and "descans" in v[0]["text"]


def test_transfer_between_buildings(state):
    find(state, "G06").update(start="10:05", end="10:25")  # PET (B) acaba 10:00; edifici A: 15 min
    v = [x for x in validate(state) if x["code"] == "transfer_rest"]
    assert len(v) == 1 and "B→A" in v[0]["text"]


def test_participant_availability(state):
    find(state, "G07").update(start="14:45", end="15:05")
    assert ("R09", "participant_unavailable") in codes(state)


def test_closure_also_for_provisional(state):
    state["appointments"].append(appt("X1", "W4", "A02", "2027-03-26", "09:00", "09:45", ["NEU01", "CON01"],
                                      provisional=True))
    assert ("R09", "closure") in codes(state)


def test_provisional_reserve_resources_inside_the_loaded_calendar(state):
    """Un seguiment provisional també ocupa el recurs: dos alhora o en una franja no lliure és una infracció."""
    g = find(state, "G07")
    state["appointments"].append(appt("X1", "W4", g["activity_id"], g["date"], g["start"], g["end"],
                                      g["resource_ids"], pid="P002", provisional=True))
    c = {(v["code"], v["appointment_id"]) for v in validate(state)}
    assert ("resource_overlap", "X1") in c or ("resource_overlap", "G07") in c


def test_provisional_beyond_the_loaded_calendar_skip_resources(state):
    """Després de l'última franja carregada d'un recurs no se sap si hi haurà lloc: no es comprova el recurs."""
    last = max(s["date"] for s in state["catalog"]["calendar_slots"] if s["resource_id"] == "NEU01")
    day = date.fromisoformat(last) + timedelta(days=7)
    while day.isoweekday() > 5:
        day += timedelta(days=1)
    for x in ("X1", "X2"):  # dues alhora al mateix recurs
        state["appointments"].append(appt(x, "W24", "A02", day.isoformat(), "09:00", "09:45", ["NEU01", "CON01"],
                                          provisional=True))
    mine = [v for v in validate(state) if v["appointment_id"] in ("X1", "X2")]
    assert not [v for v in mine if v["code"] in ("resource_unavailable", "resource_overlap")]
    # amb la mateixa cita en ferm, sí
    for a in state["appointments"]:
        if a["id"] in ("X1", "X2"):
            a["provisional"] = False
    assert {v["code"] for v in validate(state) if v["appointment_id"] in ("X1", "X2")} >= {"resource_unavailable"}


def test_max_active_minutes(state):
    next(p for p in state["participants"] if p["id"] == "P001")["max_active_min_day"] = 200
    assert codes(state) == {("ACT", "max_active_minutes")}  # 15/2: 30 + 45 + 20 + 120 = 215


def test_visit_order(state):
    find(state, "G08").update(date="2027-02-04", start="10:00", end="10:30")  # B empieza antes de que acabe S (5/2)
    assert ("R12", "visit_order") in codes(state)


def test_missing_and_duplicate(state):
    state["appointments"] = [a for a in state["appointments"] if a["id"] != "G04"]
    state["appointments"].append(appt("X1", "S", "A02", "2027-02-02", "11:00", "11:45", ["NEU01", "CON01"]))
    c = codes(state)
    assert ("R11", "missing_activity") in c and ("R11", "duplicate_activity") in c


def test_activity_not_in_soa(state):
    state["appointments"].append(appt("X1", "S", "A09", "2027-02-04", "10:00", "12:00", ["INF02", "CAD01"]))
    assert ("ACT", "not_in_soa") in codes(state)


# ------------------------------------------------------------------ condiciones
@pytest.mark.parametrize("expr, attrs, expected", [
    ("accepta_tau && elegible_tau", {"accepta_tau": True, "elegible_tau": True}, True),
    ("accepta_tau && elegible_tau", {"accepta_tau": True, "elegible_tau": False}, False),
    ("a || !b", {"a": False, "b": False}, True),
    ("a && (b || !c)", {"a": True, "b": False, "c": True}, False),
    ("", {}, True),
])
def test_eval_condition(expr, attrs, expected):
    assert eval_condition(expr, attrs) is expected


def test_eval_condition_rejects_code():
    with pytest.raises(ValueError):
        eval_condition("__import__('os')", {})
