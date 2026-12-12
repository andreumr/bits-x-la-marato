"""Planificació multi-estudi (E11): recursos compartits, un protocol per participant, i moure el mínim dels altres.

Segon estudi: protocols/ejemplos/memo-lite_v1.0.json (MEMO-LITE; fora de protocols/ perquè el seed no el carregui), que comparteix PET i neurologia amb NEURO-RUTA 02.
"""
import copy
import json
from datetime import date, timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.api import planning
from backend.db.connection import connect
from backend.db.seed import reset
from backend.db.state import load_state
from backend.engine import solver
from backend.engine.solver import _Planner, propose

ROOT = Path(__file__).resolve().parents[2]
MEMO = json.loads((ROOT / "protocols" / "ejemplos" / "memo-lite_v1.0.json").read_text(encoding="utf-8"))
PLAN = {"type": "initial_plan", "id": None, "text": "plan"}
COORD = {"X-Role": "coord"}
ALL_DAY = [{"weekday": w, "start": "07:00", "end": "21:00"} for w in range(1, 6)]


def memo_participant(pid, d0_min, d0_max, d0_pref=None):
    return {"id": pid, "study_id": "MEMO-LITE", "status": "screening", "d0_preferred": d0_pref or d0_min,
            "d0_min": d0_min, "d0_max": d0_max, "d0": None, "max_active_min_day": 300,
            "needs_companion_nps": False, "attributes": {}, "preference": None, "contact": None,
            "availability": ALL_DAY}


def add_memo(state, participants, protocol=None):
    state["protocols"]["MEMO-LITE"] = copy.deepcopy(protocol or MEMO)
    state["participants"] += participants


def approve(state, core):
    """Aplica l'alternativa recomanada a l'estat (com fa la API en validar) i fixa els D0."""
    alt = next(a for a in core["alternatives"] if a["recommended"])
    new = _Planner.apply(state, alt["diff"])
    d0 = {x["participant_id"]: x["d0"] for x in alt["metrics"]["per_participant"]}
    for p in new["participants"]:
        if d0.get(p["id"]):
            p["d0"] = d0[p["id"]]
    return new


@pytest.fixture(scope="module")
def base_state(tmp_path_factory):
    path = tmp_path_factory.mktemp("m") / "m.db"
    reset(path)
    conn = connect(path)
    state = load_state(conn)
    conn.close()
    return state


@pytest.fixture(scope="module")
def p001_planned(base_state):
    """NEURO-RUTA 02 amb P001 ja planificat i validat."""
    core = propose(copy.deepcopy(base_state), PLAN, participant_ids=["P001"], time_limit_s=15)
    assert core["feasible"]
    return approve(copy.deepcopy(base_state), core)


def created(core, pid):
    alt = next(a for a in core["alternatives"] if a["recommended"])
    return [d for d in alt["diff"] if d["participant_id"] == pid and d["action"] == "create"]


# ------------------------------------------------------------------ motor
def test_joint_plan_of_two_studies(base_state):
    state = copy.deepcopy(base_state)
    add_memo(state, [memo_participant("M001", "2027-02-15", "2027-02-19")])
    core = propose(state, PLAN, participant_ids=["P001", "M001"], time_limit_s=15)
    assert core["feasible"]
    for alt in core["alternatives"]:
        assert alt["validation"]["ok"], alt["validation"]["violations"]
    # cadascú amb el seu protocol
    m = created(core, "M001")
    assert {(d["visit_id"], d["activity_id"]) for d in m} == {("S", "M01"), ("S", "M02"), ("B", "M03"), ("W12", "M03")}
    assert {d["activity_id"] for d in created(core, "P001")} >= {"A06", "A09"}  # A01 i A05 ja són al seed
    per = {x["participant_id"]: x for x in core["alternatives"][0]["metrics"]["per_participant"]}
    assert "2027-02-15" <= per["M001"]["d0"] <= "2027-02-19"
    b = next(d for d in m if d["visit_id"] == "B")
    assert b["after"]["date"] == per["M001"]["d0"]  # àncora de MEMO-LITE: M03 a la basal


def test_new_study_respects_the_other_studys_appointments(p001_planned):
    state = copy.deepcopy(p001_planned)
    add_memo(state, [memo_participant("M001", "2027-02-15", "2027-02-19")])
    core = propose(state, PLAN, participant_ids=["M001"], time_limit_s=10)
    assert core["feasible"] and "notice" not in core
    alt = next(a for a in core["alternatives"] if a["recommended"])
    assert {d["participant_id"] for d in alt["diff"]} == {"M001"}  # P001 no es toca
    assert alt["validation"]["ok"], alt["validation"]["violations"]  # cap solapament amb les cites de P001


def _squeeze_pet_onto_p001(state):
    """MEMO-LITE només pot fer el PET els dies en què el PET està ocupat just per P001."""
    pet = next(a for a in state["appointments"] if a["participant_id"] == "P001" and a["activity_id"] == "A06")
    x = date.fromisoformat(pet["date"])
    d0 = x + timedelta(days=1)
    while d0.isoweekday() > 5:
        d0 += timedelta(days=1)
    protocol = copy.deepcopy(MEMO)
    first = x - timedelta(days=1)  # el consentiment (M01, abans del PET) pot anar el dia abans
    span = (d0 - first).days
    for r in protocol["rules"]:
        if r["type"] == "window" and r["visit"] == "S":
            r["min"], r["max"] = -span, -1  # S entre el dia abans del PET de P001 i D0-1
    days = {(first + timedelta(days=i)).isoformat() for i in range(span)}
    busy = {(r, pet["date"]) for r in pet["resource_ids"]}
    slots = []
    for s in state["catalog"]["calendar_slots"]:
        if s["resource_id"] in ("PET01", "PET_SALA") and s["date"] in days and s["status"] == "FREE":
            if (s["resource_id"], s["date"]) in busy:  # només l'estona exacta de P001 (amb el marge)
                end = int(pet["end"][:2]) * 60 + int(pet["end"][3:]) + 10
                slots.append({**s, "start": pet["start"], "end": f"{end // 60:02d}:{end % 60:02d}"})
            continue
        slots.append(s)
    state["catalog"]["calendar_slots"] = slots
    add_memo(state, [memo_participant("M001", d0.isoformat(), d0.isoformat())], protocol)
    return pet


def test_infeasible_without_moving_the_other_study(p001_planned):
    state = copy.deepcopy(p001_planned)
    _squeeze_pet_onto_p001(state)
    core = propose(state, PLAN, participant_ids=["M001"], time_limit_s=10, move_others=False)
    assert core["feasible"] is False
    assert "PET" in core["infeasibility"]["cause"]


def test_moves_the_minimum_of_the_other_study_and_explains_it(p001_planned):
    state = copy.deepcopy(p001_planned)
    pet = _squeeze_pet_onto_p001(state)
    core = propose(state, PLAN, participant_ids=["M001"], time_limit_s=15)
    assert core["feasible"]
    rec = next(a for a in core["alternatives"] if a["recommended"])
    assert rec["profile"] == "min_changes" and rec["validation"]["ok"], rec["validation"]["violations"]
    n = core["notice"]
    assert n["kind"] == "moves_other_participants" and n["planned_studies"] == ["MEMO-LITE"]
    assert n["moved_participants"] == {"NEURO-RUTA-02": ["P001"]} and n["moved_appointments"] >= 1
    assert "No hi ha agenda per a MEMO-LITE sense moure cites ja planificades" in n["text"]
    # el PET de P001 se'n va a un altre dia; el D0 de P001 (ja validat) no canvia
    moves = {d["activity_id"]: d for d in rec["diff"] if d["participant_id"] == "P001" and d["action"] == "move"}
    assert "A06" in moves and moves["A06"]["after"]["date"] != pet["date"]
    assert "A09" not in moves
    assert {d["participant_id"] for d in rec["diff"]} <= {"P001", "M001"}


def test_participants_of_a_study_without_protocol_are_not_planned(base_state):
    """Un estudi en esborrany (sense protocol publicat) no entra a les replanificacions de tothom."""
    state = copy.deepcopy(base_state)
    state["participants"].append({**memo_participant("M001", "2027-02-15", "2027-02-19")})
    assert "M001" not in solver._active(state)


# ------------------------------------------------------------------ API
@pytest.fixture
def client(tmp_path, monkeypatch):
    db = tmp_path / "api.db"
    monkeypatch.setenv("ASSAIGHUB_DB", str(db))
    monkeypatch.setattr(planning, "SCENARIOS", tmp_path / "scenarios")
    reset(db)
    from backend.api.main import app
    with TestClient(app) as c:
        yield c


@pytest.fixture
def engine(monkeypatch):
    class Fake:
        calls = []
        result = {"feasible": True, "infeasibility": None, "warnings": [], "alternatives": [
            {"profile": "min_changes", "label": "Menys canvis", "recommended": True,
             "metrics": {"changed": 0, "per_participant": []}, "diff": []}]}

    def fake(state, reason, **kw):
        Fake.calls.append({"state": state, "reason": reason, **kw})
        return json.loads(json.dumps(Fake.result))
    monkeypatch.setattr(solver, "propose", fake)
    return Fake


def create_memo_study(c, publish=True):
    assert c.post("/studies", headers=COORD, json={"id": "MEMO-LITE", "name": "MEMO-LITE"}).status_code == 201
    c.post("/studies/MEMO-LITE/protocol/drafts", headers=COORD, json=MEMO).raise_for_status()
    if publish:
        r = c.post("/studies/MEMO-LITE/protocol/publish", headers=COORD, json={"version": "1.0"})
        assert r.status_code == 200, r.json()
    for pid in ("M001", "M002"):
        p = memo_participant(pid, "2027-02-15", "2027-02-19")
        body = {k: p[k] for k in ("id", "d0_preferred", "d0_min", "d0_max", "max_active_min_day", "availability")}
        assert c.post("/studies/MEMO-LITE/participants", headers=COORD, json=body).status_code == 201


def test_plan_several_studies_at_once(client, engine):
    create_memo_study(client)
    prop = client.post("/plan", headers=COORD, json={}).json()
    call = engine.calls[-1]
    assert set(call["participant_ids"]) == {f"P{i:03d}" for i in range(1, 11)} | {"MEMO-LITE-M001", "MEMO-LITE-M002"}
    assert set(call["state"]["protocols"]) == {"NEURO-RUTA-02", "MEMO-LITE"}
    assert prop["reason"]["type"] == "initial_plan" and prop["reason"]["id"] == "MEMO-LITE+NEURO-RUTA-02"
    assert "MEMO-LITE, NEURO-RUTA-02" in prop["reason"]["text"]

    client.post("/plan", headers=COORD, json={"study_ids": ["MEMO-LITE"], "participant_ids": ["MEMO-LITE-M002"]})
    assert engine.calls[-1]["participant_ids"] == ["MEMO-LITE-M002"]


def test_plan_one_study_sees_all_studies(client, engine):
    """Planificar un estudi carrega l'estat de tots: les cites dels altres ocupen els recursos compartits."""
    create_memo_study(client)
    client.post("/studies/MEMO-LITE/plan", headers=COORD, json={})
    call = engine.calls[-1]
    assert call["participant_ids"] == ["MEMO-LITE-M001", "MEMO-LITE-M002"] and call["move_others"] is True
    assert {p["study_id"] for p in call["state"]["participants"]} == {"NEURO-RUTA-02", "MEMO-LITE"}
    client.post("/studies/MEMO-LITE/plan", headers=COORD, json={"move_others": False})
    assert engine.calls[-1]["move_others"] is False


def test_plan_checks(client, engine):
    create_memo_study(client, publish=False)
    r = client.post("/studies/MEMO-LITE/plan", headers=COORD, json={})
    assert r.status_code == 409 and r.json()["error"]["code"] == "no_protocol"
    # sense protocol publicat, /plan sense estudis només planifica els que en tenen
    client.post("/plan", headers=COORD, json={})
    assert not {"MEMO-LITE-M001", "MEMO-LITE-M002"} & set(engine.calls[-1]["participant_ids"])
    r = client.post("/studies/NEURO-RUTA-02/plan", headers=COORD, json={"participant_ids": ["P001", "MEMO-LITE-M001"]})
    assert r.status_code == 400 and r.json()["error"]["details"] == {"ids": ["MEMO-LITE-M001"]}
    assert client.post("/plan", headers=COORD, json={"study_ids": ["NOPE"]}).status_code == 404
    assert client.post("/plan", headers=P001_ROLE, json={}).status_code == 403


P001_ROLE = {"X-Role": "participant:P001"}


def test_notice_is_kept_and_explained_in_the_alert(client, engine):
    create_memo_study(client)
    engine.result = {**engine.result, "notice": {
        "kind": "moves_other_participants", "text": "No hi ha agenda per a MEMO-LITE sense moure cites ja planificades.",
        "planned_studies": ["MEMO-LITE"], "moved_appointments": 1, "moved_participants": {"NEURO-RUTA-02": ["P001"]}}}
    prop = client.post("/studies/MEMO-LITE/plan", headers=COORD, json={}).json()
    assert prop["notice"]["moved_participants"] == {"NEURO-RUTA-02": ["P001"]}
    assert client.get(f"/proposals/{prop['id']}", headers=COORD).json()["notice"]["kind"] == "moves_other_participants"
    alert = next(a for a in client.get("/alerts?status=open", headers=COORD).json()["items"]
                 if a["proposal_id"] == prop["id"])
    assert alert["type"] == "pending_validation" and alert["cause"].startswith("No hi ha agenda per a MEMO-LITE")


def test_each_study_has_its_own_participant_codes(client):
    """P001 a MEMO-LITE encara que NEURO-RUTA-02 ja tingui un P001: el codi és per estudi, l'id és global."""
    assert client.post("/studies", headers=COORD, json={"id": "MEMO-LITE", "name": "MEMO-LITE"}).status_code == 201
    body = {k: v for k, v in memo_participant("P001", "2027-02-15", "2027-02-19").items()
            if k in ("id", "d0_preferred", "d0_min", "d0_max", "max_active_min_day", "availability")}
    r = client.post("/studies/MEMO-LITE/participants", headers=COORD, json=body)
    assert r.status_code == 201, r.json()
    assert r.json()["id"] == "MEMO-LITE-P001" and r.json()["code"] == "P001"
    # l'id global sempre porta l'estudi, també amb un codi que cap altre estudi fa servir
    r = client.post("/studies/MEMO-LITE/participants", headers=COORD, json={**body, "id": "P050"}).json()
    assert r["id"] == "MEMO-LITE-P050" and r["code"] == "P050"
    # dins del mateix estudi, el codi no es pot repetir
    r = client.post("/studies/MEMO-LITE/participants", headers=COORD, json=body)
    assert r.status_code == 409 and r.json()["error"]["code"] == "participant_exists"
    items = client.get("/studies/MEMO-LITE/participants", headers=COORD).json()["items"]
    assert {(p["id"], p["code"]) for p in items} == {("MEMO-LITE-P001", "P001"), ("MEMO-LITE-P050", "P050")}
    neuro = client.get("/studies/NEURO-RUTA-02/participants", headers=COORD).json()["items"]
    assert next(p for p in neuro if p["id"] == "P001")["code"] == "P001"
    me = client.get("/participants/MEMO-LITE-P001", headers={"X-Role": "participant:MEMO-LITE-P001"})
    assert me.status_code == 200 and me.json()["participant"]["code"] == "P001"


def test_publishing_a_protocol_whose_anchor_visit_excludes_day_zero_is_refused(client):
    bad = json.loads(json.dumps(MEMO))
    for v in bad["visits"]:
        if v["id"] == "B":
            v["window"] = [2, 6]
    for r in bad["rules"]:
        if r["type"] == "window" and r["visit"] == "B":
            r["min"], r["max"] = 2, 6
    assert client.post("/studies", headers=COORD, json={"id": "MEMO-LITE", "name": "MEMO-LITE"}).status_code == 201
    client.post("/studies/MEMO-LITE/protocol/drafts", headers=COORD, json=bad).raise_for_status()
    checks = client.post("/studies/MEMO-LITE/protocol/validate", headers=COORD, json=bad).json()["checks"]
    assert any(c["code"] == "anchor_window" and c["level"] == "error" for c in checks)
    r = client.post("/studies/MEMO-LITE/protocol/publish", headers=COORD, json={"version": "1.0"})
    assert r.status_code == 409, r.json()
