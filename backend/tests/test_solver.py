"""Motor real (CP-SAT) con casos pequeños, y aplicación de incidencias."""
import copy

import pytest

from backend.db.connection import connect
from backend.db.seed import reset
from backend.db.state import load_state
from backend.engine import incidents
from backend.engine.solver import propose
from backend.engine.validator import validate

from .test_validator import GOLDEN, appt

PLAN = {"type": "initial_plan", "id": None, "text": "plan"}


@pytest.fixture(scope="module")
def base_state(tmp_path_factory):
    path = tmp_path_factory.mktemp("s") / "s.db"
    reset(path)
    conn = connect(path)
    state = load_state(conn)
    conn.close()
    return state


@pytest.fixture
def state(base_state):
    return copy.deepcopy(base_state)




# ------------------------------------------------------------------ planificación
def test_joint_plan_two_participants(state):
    core = propose(state, PLAN, participant_ids=["P001", "P002"], time_limit_s=15)
    assert core["feasible"] and {a["profile"] for a in core["alternatives"]} == {"min_changes", "min_days", "earliest"}
    for alt in core["alternatives"]:
        assert alt["validation"]["ok"], alt["validation"]["violations"]
        per = {x["participant_id"]: x for x in alt["metrics"]["per_participant"]}
        assert "2027-02-13" <= per["P001"]["d0"] <= "2027-02-18"
        assert "2027-02-15" <= per["P002"]["d0"] <= "2027-02-20"
        created = [d for d in alt["diff"] if d["action"] == "create"]
        assert {d["visit_id"] for d in created} >= {"S", "B", "W4", "W24"}
        assert all(d["after"].get("provisional") for d in created if d["visit_id"].startswith("W"))
        assert not any(d["activity_id"] == "A07" and d["participant_id"] == "P002" for d in created)  # sin tau
    assert next(a for a in core["alternatives"] if a["recommended"])["profile"] == "min_days"


def test_replan_e01_moves_only_the_rm(state):
    state["appointments"] += [appt(*g) for g in GOLDEN]
    state["participants"][0]["d0"] = "2027-02-15"
    inc = {"type": "BLOCK_RESOURCE", "target_id": "RM01", "date_from": "2027-02-02", "date_to": None,
           "start": "09:00", "end": "13:00"}
    core = propose(state, {"type": "incident", "id": "E01", "text": "E01"}, participant_ids=["P001"],
                   incident=inc, time_limit_s=15)
    alt = next(a for a in core["alternatives"] if a["profile"] == "min_changes")
    assert alt["validation"]["ok"]
    moved = [d for d in alt["diff"] if d["action"] == "move" and not d["after"].get("provisional")]
    assert [d["appointment_id"] for d in moved] == ["AP002"]
    after = moved[0]["after"]
    assert not (after["date"] == "2027-02-02" and "08:50" < after["start"] < "13:00")


# ------------------------------------------------------------------ inviabilidad
def test_e06_pet_blocked_is_explained(state):
    inc = {"type": "BLOCK_GROUP", "target_id": "PET", "date_from": "2027-02-01", "date_to": "2027-03-31",
           "start": "08:00", "end": "14:00"}
    core = propose(state, {"type": "incident", "id": "E06", "text": "E06"}, incident=inc, time_limit_s=10)
    assert not core["feasible"]
    inf = core["infeasibility"]
    assert inf["blocking"] == {"resources": ["PET01"], "rules": ["R02-window-S"]}
    # una incidència només replanifica qui ja té cites (a l'estat inicial, P001; a la demo, després de planificar, tots)
    assert inf["affected"] == ["P001"] and "1 de febrer al 31 de març" in inf["cause"]
    assert inf["check"]["kind"] == "capacity"  # ho detecta la comprovació prèvia, sense executar el motor


def test_e05_availability_is_explained(state):
    inc = {"type": "LIMIT_AVAILABILITY", "target_id": "P003",
           "description": "Substituir disponibilitat per dimarts i divendres 08:00-12:00"}
    core = propose(state, {"type": "incident", "id": "E05", "text": "E05"}, participant_ids=["P003"],
                   incident=inc, time_limit_s=10)
    assert not core["feasible"]
    assert core["infeasibility"]["affected"] == ["P003"] and "visita B" in core["infeasibility"]["cause"]


# ------------------------------------------------------------------ incidencias sobre el estado
def test_block_resources_splits_free_slots(state):
    incidents.block_resources(state, {"RM01"}, "2027-02-02", None, "09:00", "13:00")
    rm = [(s["start"], s["end"], s["status"]) for s in state["catalog"]["calendar_slots"]
          if s["resource_id"] == "RM01" and s["date"] == "2027-02-02"]
    assert ("09:00", "13:00", "BUSY") in rm and ("08:00", "09:00", "FREE") in rm and ("13:00", "14:00", "FREE") in rm


def test_parse_availability():
    assert incidents.parse_availability("dimarts i divendres 08:00-12:00") == [
        {"weekday": 2, "start": "08:00", "end": "12:00"}, {"weekday": 5, "start": "08:00", "end": "12:00"}]


def test_result_delay_scoped_to_first_visit(state):
    state["appointments"] += [appt(*g) for g in GOLDEN]
    incidents.apply_incident(state, {"type": "RESULT_DELAY", "target_id": "P001", "reference": "A05",
                                     "description": "Afegir 3 dies naturals"})
    assert state["result_delay_extra"] == [{"participant_id": "P001", "activity_id": "A05", "visit_id": "S", "days": 3}]
    assert any(v["code"] == "needs_result" for v in validate(state))


# ------------------------------------------------------------------ seguiments que no hi caben
def _w8(state, pid="P002", d0="2027-02-17"):
    p = next(x for x in state["participants"] if x["id"] == pid)
    p["d0"] = p["d0_min"] = p["d0_max"] = p["d0_preferred"] = d0  # W8 = D0+52..D0+60 = 10..18 d'abril
    return "2027-04-10", "2027-04-18"


def test_followup_without_room_is_left_unscheduled_with_a_clear_cause(state):
    """Si una visita de seguiment no hi cap, no s'inventen cites: es deixa sense programar i s'explica per què."""
    lo, hi = _w8(state)
    for s in state["catalog"]["calendar_slots"]:
        if s["resource_id"] == "RM01" and lo <= s["date"] <= hi:
            s["status"] = "BUSY"  # la RM tancada tota la finestra de W8
    core = propose(state, PLAN, participant_ids=["P002"], time_limit_s=10)
    assert core["feasible"]
    for alt in core["alternatives"]:
        assert alt["validation"]["ok"], alt["validation"]["violations"]
        visits = {d["visit_id"] for d in alt["diff"] if d["action"] == "create"}
        assert "W8" not in visits and {"W4", "W12", "W16"} <= visits  # la resta de seguiments sí
        (u,) = alt["unscheduled"]
        assert (u["participant_id"], u["visit_id"], u["kind"]) == ("P002", "W8", "availability")
        assert u["title"] == "No s'ha pogut programar la visita W8 (Setmana 8) de P002"
        assert "RM cerebral necessita Equip RM, que no té cap hora lliure entre el 10 i el 18 d'abril" in u["cause"]
        assert u["suggestions"]


def test_followup_blocked_by_other_participants_says_so(state):
    """Si el que falta és lloc perquè altres participants ja ho tenen reservat, el motiu ho diu."""
    from backend.engine.model import DAY, _u
    from backend.engine.solver import _Planner
    lo, hi = _w8(state)
    pl = _Planner(state, ["P002"])
    firm = pl.plan_firm(10, initial=True)["min_days"]
    taken = [(s["resource_id"], pl.ctx.idx(s["date"]) * DAY + _u(s["start"]), pl.ctx.idx(s["date"]) * DAY + _u(s["end"]))
             for s in state["catalog"]["calendar_slots"]
             if s["resource_id"] in ("RM01", "RM_SALA") and lo <= s["date"] <= hi and s["status"] == "FREE"]
    real = pl._occupied
    pl._occupied = lambda ctx, ex, whole=False: real(ctx, ex, whole) + taken  # la RM, plena d'altres participants
    fu = pl.plan_followups(firm, "Menys dies")
    assert not any(k[1] == "W8" for k in fu) and any(k[1] == "W12" for k in fu)
    (u,) = pl.unscheduled
    assert u["kind"] == "busy" and "reservats per a altres participants" in u["cause"]


def test_withdrawn_participant_is_never_planned(state):
    """Encara que algú el demani, qui ha retirat el consentiment no es planifica ni fa saltar el validador."""
    next(p for p in state["participants"] if p["id"] == "P003")["status"] = "withdrawn"
    core = propose(state, PLAN, participant_ids=["P002", "P003"], time_limit_s=10)
    assert core["feasible"]
    for alt in core["alternatives"]:
        assert alt["validation"]["ok"], alt["validation"]["violations"]
        assert {d["participant_id"] for d in alt["diff"]} == {"P002"}


def test_request_only_replans_the_people_already_planned(state):
    """Reprogramar una cita (sol·licitud del participant o activitat no realitzada) no planifica qui encara no té
    cites: només la persona afectada i, si cal, les cites que ja tenen els altres."""
    planned = {a["participant_id"] for a in state["appointments"] if a["status"] != "cancelled"}
    assert planned == {"P001"}  # a l'estat inicial només P001 té cites
    ap = next(a for a in state["appointments"] if a["participant_id"] == "P001" and a["activity_id"] == "A05")
    core = propose(state, {"type": "request", "id": "SOL-X", "text": "x"}, request={"appointment_id": ap["id"]},
                   time_limit_s=10)
    assert core["feasible"], core.get("infeasibility")
    for alt in core["alternatives"]:
        assert {d["participant_id"] for d in alt["diff"]} <= planned, alt["diff"][:3]
        assert not [d for d in alt["diff"] if d["action"] == "create" and d["participant_id"] != "P001"]


def test_request_never_leaves_the_appointment_on_its_day(state):
    """Una sol·licitud de canvi mai torna la cita al mateix dia (ni a la mateixa hora)."""
    ap = next(a for a in state["appointments"] if a["participant_id"] == "P001" and a["activity_id"] == "A05")
    core = propose(state, {"type": "request", "id": "SOL-X", "text": "x"}, request={"appointment_id": ap["id"]},
                   time_limit_s=10)
    assert core["feasible"]
    for alt in core["alternatives"]:
        (d,) = [x for x in alt["diff"] if x.get("appointment_id") == ap["id"]]
        assert d["action"] == "move" and d["after"]["date"] != ap["date"]


def test_request_guard_drops_alternatives_that_keep_the_appointment(state, monkeypatch):
    """Si algun camí del motor deixés la cita on era, la garantia final no la proposa i ho explica."""
    from backend.engine import incidents, solver
    ap = next(a for a in state["appointments"] if a["participant_id"] == "P001" and a["activity_id"] == "A05")
    monkeypatch.setattr(incidents, "apply_request", lambda st, rid: None)  # sense bloquejar el dia
    assert not solver._answers_request([], ap["id"], ap["date"])
    assert not solver._answers_request([{"appointment_id": ap["id"], "action": "move", "after": {"date": ap["date"]}}],
                                       ap["id"], ap["date"])
    core = propose(state, {"type": "request", "id": "SOL-X", "text": "x"}, request={"appointment_id": ap["id"]},
                   time_limit_s=10)
    for alt in core["alternatives"]:
        (d,) = [x for x in alt["diff"] if x.get("appointment_id") == ap["id"]]
        assert d["after"]["date"] != ap["date"]
    if not core["feasible"]:
        assert "només la podia deixar on era" in core["infeasibility"]["cause"]
