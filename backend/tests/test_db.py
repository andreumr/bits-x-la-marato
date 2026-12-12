import json
from pathlib import Path

import pytest

from backend.db import repo
from backend.db.connection import connect, transaction
from backend.db.seed import availability_slots, reset
from backend.db.state import copy_state, load_state

ROOT = Path(__file__).resolve().parents[2]
GEN = ROOT / "data" / "generated"
STUDY = "NEURO-RUTA-02"


@pytest.fixture
def conn(tmp_path):
    path = tmp_path / "test.db"
    reset(path)
    c = connect(path)
    yield c
    c.close()


def gen(name):
    return json.loads((GEN / name).read_text(encoding="utf-8"))


# ------------------------------------------------------------------ sembrat
def test_seed_counts(conn):
    assert len(repo.resources(conn)) == 18
    assert len(repo.participant_ids(conn, STUDY)) == 10
    assert [a["id"] for a in repo.list_appointments(conn)] == ["AP001", "AP002"]
    assert repo.today(conn) == "2027-01-31"
    assert len(repo.incident_scenarios(conn)) == 6


def test_reserved_slots_become_free_and_merge(conn):
    slots = repo.calendar_slots(conn, "2027-02-01", "2027-02-01", ["NEU01"])
    assert [(s["start"], s["end"], s["status"]) for s in slots] == [("08:00", "14:00", "FREE")]
    assert not [s for s in repo.calendar_slots(conn) if s["status"] not in ("FREE", "BUSY")]


def test_availability_slots_keeps_busy():
    out = availability_slots([
        {"resource_id": "R", "date": "d", "start": "08:00", "end": "09:00", "status": "FREE", "reference": None},
        {"resource_id": "R", "date": "d", "start": "09:00", "end": "10:00", "status": "BUSY", "reference": "X"},
        {"resource_id": "R", "date": "d", "start": "10:00", "end": "11:00", "status": "RESERVED", "reference": "AP9"},
        {"resource_id": "R", "date": "d", "start": "11:00", "end": "12:00", "status": "FREE", "reference": None},
    ])
    assert [(s["start"], s["end"], s["status"]) for s in out] == [
        ("08:00", "09:00", "FREE"), ("09:00", "10:00", "BUSY"), ("10:00", "12:00", "FREE")]


# ------------------------------------------------------------------ calendari amb reserves derivades
def test_calendar_derives_reservations_with_buffer(conn):
    cal = repo.calendar(conn, "2027-02-01", "2027-02-01", group="NEU")
    neu01 = next(r for r in cal["resources"] if r["id"] == "NEU01")
    assert [(s["start"], s["end"], s["status"], s["appointment_id"]) for s in neu01["slots"]] == [
        ("08:00", "09:00", "FREE", None), ("09:00", "09:40", "RESERVED", "AP001"), ("09:40", "14:00", "FREE", None)]
    assert neu01["occupancy"] == [{"date": "2027-02-01", "pct": 11}]  # 40 de 360 min


def test_calendar_matches_original_csv_reservations(conn):
    """Les reserves derivades coincideixen amb les franges RESERVED originals."""
    original = {(s["resource_id"], s["date"], s["start"], s["end"])
                for s in gen("catalog.json")["calendar_slots"] if s["status"] == "RESERVED"}
    cal = repo.calendar(conn, "2027-01-31", "2027-02-07")
    derived = {(r["id"], s["date"], s["start"], s["end"])
               for r in cal["resources"] for s in r["slots"] if s["status"] == "RESERVED"}
    assert derived == original


def test_cancelled_and_provisional_do_not_reserve(conn):
    repo.update_appointment(conn, "AP001", status="cancelled")
    repo.insert_appointment(conn, {"participant_id": "P002", "visit_id": "W4", "activity_id": "A02",
                                   "date": "2027-02-01", "start": "10:00", "end": "10:45",
                                   "resource_ids": ["NEU01", "CON01"], "provisional": True})
    cal = repo.calendar(conn, "2027-02-01", "2027-02-01", group="NEU")
    neu01 = next(r for r in cal["resources"] if r["id"] == "NEU01")
    assert [s["status"] for s in neu01["slots"]] == ["FREE"]


# ------------------------------------------------------------------ protocol
def test_protocol_roundtrip(conn):
    original = json.loads((ROOT / "protocols" / "neuro-ruta-02_v2.1.json").read_text(encoding="utf-8"))
    assert repo.get_protocol(conn, STUDY) == original


def test_draft_and_publish(conn):
    proto = repo.get_protocol(conn, STUDY)
    repo.save_draft(conn, STUDY, {**proto, "name": "Esborrany"})
    assert repo.get_protocol(conn, STUDY, "draft")["name"] == "Esborrany"
    assert repo.get_protocol(conn, STUDY)["version"] == "2.1"
    repo.publish_protocol(conn, STUDY, "2.2", repo.get_protocol(conn, STUDY, "draft"))
    assert repo.get_protocol(conn, STUDY)["version"] == "2.2"
    assert repo.get_protocol(conn, STUDY, "draft") is None


def test_create_study(conn):
    s = repo.create_study(conn, "MEMO-LITE", "MEMO-LITE", "Promotor 2")
    assert s["status"] == "draft" and s["protocol_version"] is None and s["participants_total"] == 0
    assert repo.get_protocol(conn, "MEMO-LITE", "draft")["visits"] == []


# ------------------------------------------------------------------ formes del contracte
def test_study_summary(conn):
    [s] = repo.list_studies(conn)
    assert s["participants_by_status"] == {"screening": 10}
    assert s["next_visit"] == "2027-02-01" and s["protocol_version"] == "2.1"


def test_participant_route(conn):
    r = repo.get_participant(conn, "P001")
    assert [a["id"] for a in r["appointments"]] == ["AP001", "AP002"]
    assert r["appointments"][0]["activity_name"] == "Consentiment informat"
    assert r["appointments"][0]["location"] == {"building": "A", "room": "Consulta 1"}
    s = next(w for w in r["windows"] if w["visit_id"] == "S")
    assert (s["from"], s["to"], s["status"]) == ("2027-01-18", "2027-02-14", "scheduled")
    assert {p["activity_id"]: p["available_at"] for p in r["pending_results"]} == {"A05": "2027-02-03T08:00"}
    assert "history" not in repo.get_participant(conn, "P001", include_history=False)


def test_participants_summary(conn):
    items = {p["id"]: p for p in repo.list_participants(conn, STUDY)}
    assert items["P001"]["next_appointment"]["id"] == "AP001"
    assert items["P001"]["days_in_hospital"] == 2
    assert items["P002"]["next_appointment"] is None and items["P002"]["current_visit"] == "S"


# ------------------------------------------------------------------ documents i IDs
def test_ids_and_documents(conn):
    p = repo.insert_proposal(conn, {"status": "pending", "created_at": "2027-02-01T12:05", "feasible": True,
                                    "alternatives": [{"profile": "min_changes", "metrics": {"changed": 1,
                                                      "per_participant": []}, "diff": [{"a": 1}]}]})
    assert p["id"] == "PR-001"
    assert repo.insert_proposal(conn, {"status": "pending", "created_at": "2027-02-01T12:06",
                                       "alternatives": []})["id"] == "PR-002"
    [summary, _] = list(reversed(repo.list_proposals(conn, "pending")))
    assert "diff" not in summary["alternatives"][0] and "per_participant" not in summary["alternatives"][0]["metrics"]
    assert repo.get_proposal(conn, "PR-001")["alternatives"][0]["diff"] == [{"a": 1}]
    assert repo.next_appointment_id(conn) == "AP003"


def test_changelog_filter_by_participant(conn):
    repo.insert_changelog(conn, {"at": "2027-02-01T12:10", "actor": "coord", "role": "coord",
                                 "entity": {"type": "appointment", "id": "AP002"}, "participant_id": "P001",
                                 "before": None, "after": None, "reason": "E01", "validation": "approved"})
    assert len(repo.list_changelog(conn, participant_id="P001")) == 1
    assert repo.list_changelog(conn, participant_id="P002") == []


def test_alerts_by_section(conn):
    repo.insert_alert(conn, {"type": "critical", "priority": 1, "title": "PET", "cause": "",
                             "resource_ids": ["PET01"], "participant_ids": ["P001"], "proposal_id": None,
                             "created_at": "2027-02-01T08:00", "status": "open"})
    assert len(repo.list_alerts(conn, "open", section="imatge")) == 1
    assert repo.list_alerts(conn, "open", section="neurologia") == []


def test_transaction_rolls_back(conn):
    with pytest.raises(RuntimeError):
        with transaction(conn):
            repo.update_appointment(conn, "AP001", status="cancelled")
            raise RuntimeError
    assert repo.get_appointment(conn, "AP001")["status"] == "confirmed"


# ------------------------------------------------------------------ estat per al motor
def test_load_state_matches_generated(conn):
    state = load_state(conn)
    assert state["today"] == "2027-01-31"
    assert set(state["protocols"]) == {STUDY}
    original = {p["id"]: p for p in gen("participants.json")["participants"]}
    for p in state["participants"]:
        assert {k: p[k] for k in original[p["id"]]} == original[p["id"]]
    ops = {a["id"]: a for a in gen("operations.json")["appointments"]}
    for a in state["appointments"]:
        assert {k: a[k] for k in ops[a["id"]]} == ops[a["id"]]
    assert state["catalog"]["post_buffer_min"] == 10


def test_copy_state_is_independent(conn):
    state = load_state(conn)
    c = copy_state(state)
    c["appointments"][0]["status"] = "cancelled"
    assert state["appointments"][0]["status"] == "confirmed"
