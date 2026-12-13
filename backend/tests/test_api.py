import json

import pytest
from fastapi.testclient import TestClient

from backend.api import planning
from backend.db.seed import reset
from backend.engine import solver

STUDY = "NEURO-RUTA-02"
COORD = {"X-Role": "coord"}
P001 = {"X-Role": "participant:P001"}


@pytest.fixture
def client(tmp_path, monkeypatch):
    db = tmp_path / "api.db"
    monkeypatch.setenv("ASSAIGHUB_DB", str(db))
    monkeypatch.setattr(planning, "SCENARIOS", tmp_path / "scenarios")
    reset(db)
    from backend.api.main import app
    with TestClient(app) as c:
        yield c


def move_ap002(date="2027-02-04", start="10:30", end="11:20"):
    return {"appointment_id": "AP002", "participant_id": "P001", "visit_id": "S", "activity_id": "A05",
            "action": "move",
            "before": {"date": "2027-02-02", "start": "09:00", "end": "09:50", "resource_ids": ["RM01", "RM_SALA"]},
            "after": {"date": date, "start": start, "end": end, "resource_ids": ["RM01", "RM_SALA"]}}


def feasible(diff):
    return {"feasible": True, "infeasibility": None, "alternatives": [
        {"profile": "min_changes", "label": "Menys canvis", "recommended": True,
         "metrics": {"changed": len(diff), "per_participant": []}, "diff": diff}]}


INFEASIBLE = {"feasible": False, "alternatives": [], "infeasibility": {
    "cause": "No hi ha franges de PET", "blocking": {"resources": ["PET01"], "rules": ["R02-window-S"]},
    "affected": ["P001", "P002"], "suggestions": ["Habilitar franges extraordinàries"]}}


@pytest.fixture(autouse=True)
def no_engine(monkeypatch):
    """Por defecto, sin motor (rápido y determinista). El fixture engine lo sustituye por uno falso."""
    def unavailable(*a, **kw):
        raise NotImplementedError
    monkeypatch.setattr(solver, "propose", unavailable)


@pytest.fixture
def engine(monkeypatch):
    """Motor fals: retorna el que se li posa a engine.result."""
    class Fake:
        result = feasible([move_ap002()])
        calls = []

    def propose(state, reason, **kw):
        Fake.calls.append((reason, kw))
        return json.loads(json.dumps(Fake.result))
    monkeypatch.setattr(solver, "propose", propose)
    return Fake


# ------------------------------------------------------------------ general i rols
def test_health_and_meta_without_role(client):
    assert client.get("/health").json() == {"status": "ok"}
    meta = client.get("/meta").json()
    assert meta["today"] == "2027-01-31"
    ids = [r["id"] for r in meta["roles"]]
    assert "coord" in ids and "section:neuropsicologia" in ids and "participant:P010" in ids


def test_role_required_and_checked(client):
    assert client.get("/studies").status_code == 403
    r = client.get("/studies", headers={"X-Role": "participant:P999"})
    assert r.status_code == 403 and r.json()["error"]["code"] == "role_invalid"
    assert client.get("/studies", headers=P001).json()["error"]["code"] == "forbidden"


def test_participant_sees_only_own_route_without_history(client):
    r = client.get("/participants/P001", headers=P001).json()
    assert "history" not in r and [a["id"] for a in r["appointments"]] == ["AP001", "AP002"]
    assert client.get("/participants/P002", headers=P001).status_code == 403
    assert "history" in client.get("/participants/P001", headers=COORD).json()


def test_validation_error_shape(client):
    r = client.post("/proposals/PR-001/approve", headers=COORD, json={})
    assert r.status_code == 400 and r.json()["error"]["code"] == "invalid_request"


# ------------------------------------------------------------------ estudis i protocol
def test_studies_and_participants(client):
    [s] = client.get("/studies", headers=COORD).json()["items"]
    assert s["id"] == STUDY and s["participants_total"] == 10
    items = client.get(f"/studies/{STUDY}/participants", headers=COORD).json()["items"]
    assert len(items) == 10 and items[0]["next_appointment"]["id"] == "AP001"


def test_protocol_validate(client):
    proto = client.get(f"/studies/{STUDY}/protocol", headers=COORD).json()
    ok = client.post(f"/studies/{STUDY}/protocol/validate", headers=COORD, json=proto).json()
    assert ok["ok"] and all(c["level"] == "warning" for c in ok["checks"])
    proto["rules"].append({"id": "RX", "type": "order", "before": "A02", "after": "A03", "scope": "same_visit"})
    bad = client.post(f"/studies/{STUDY}/protocol/validate", headers=COORD, json=proto).json()
    assert not bad["ok"] and "order_cycle" in [c["code"] for c in bad["checks"]]


def test_new_study_draft_publish(client):
    assert client.post("/studies", headers=COORD, json={"id": "MEMO-LITE", "name": "MEMO-LITE"}).status_code == 201
    draft = client.get("/studies/MEMO-LITE/protocol?version=draft", headers=COORD).json()
    r = client.post("/studies/MEMO-LITE/protocol/publish", headers=COORD, json={"version": "1.0"})
    assert r.status_code == 409 and r.json()["error"]["code"] == "protocol_invalid"  # esborrany buit

    base = client.get(f"/studies/{STUDY}/protocol", headers=COORD).json()
    draft.update({k: base[k] for k in ("participant_attributes", "visits", "activities", "soa", "rules")})
    assert client.post("/studies/MEMO-LITE/protocol/drafts", headers=COORD, json=draft).status_code == 200
    r = client.post("/studies/MEMO-LITE/protocol/publish", headers=COORD, json={"version": "1.0"})
    assert r.status_code == 200 and r.json()["version"] == "1.0"
    assert client.get("/studies/MEMO-LITE", headers=COORD).json()["status"] == "active"


# ------------------------------------------------------------------ calendari i franges
def test_calendar_and_section_filter(client):
    cal = client.get("/resources/calendar?from=2027-02-01&to=2027-02-01&group=NEU", headers=COORD).json()
    neu01 = next(r for r in cal["resources"] if r["id"] == "NEU01")
    assert any(s["status"] == "RESERVED" and s["appointment_id"] == "AP001" for s in neu01["slots"])
    mine = client.get("/resources", headers={"X-Role": "section:imatge"}).json()["items"]
    assert {r["section"] for r in mine} == {"imatge"}


def test_slots_dry_run_and_pending(client, engine):
    sec = {"X-Role": "section:neurologia"}
    body = {"date": "2027-02-01", "slots": [{"start": "10:00", "end": "14:00", "status": "FREE"}]}
    dry = client.put("/resources/NEU01/slots?dry_run=true", headers=sec, json=body).json()
    assert dry["requires_validation"] and [a["id"] for a in dry["affected_appointments"]] == ["AP001"]
    assert client.put("/resources/RM01/slots", headers=sec, json=body).status_code == 403  # no és seva

    r = client.put("/resources/NEU01/slots", headers=sec, json=body).json()
    # arriba a coordinació a l'instant com a avís; les alternatives es calculen quan coordinació l'obre
    assert r["saved"] is False and r["proposal_id"] is None and r["request_id"]
    assert client.post(f"/alerts/{r['request_id']}/propose", headers=COORD).json()["id"].startswith("PR")
    cal = client.get("/resources/calendar?from=2027-02-01&to=2027-02-01&group=NEU", headers=COORD).json()
    neu01 = next(x for x in cal["resources"] if x["id"] == "NEU01")
    assert neu01["slots"][0]["start"] == "08:00"  # encara no s'ha aplicat

    ok = {"date": "2027-02-01", "slots": [{"start": "08:00", "end": "13:00", "status": "FREE"}]}
    assert client.put("/resources/NEU02/slots", headers=sec, json=ok).json() == {"saved": True, "proposal_id": None}


# ------------------------------------------------------------------ incidències i propostes (E01, E06)
def test_incident_without_engine_saves_nothing(client):
    r = client.post("/incidents", headers=COORD, json={"scenario": "E01"})
    assert r.status_code == 501 and r.json()["error"]["code"] == "engine_unavailable"
    assert client.get("/incidents", headers=COORD).json()["items"] == []


def test_e01_incident_approve_flow(client, engine):
    r = client.post("/incidents", headers=COORD, json={"scenario": "E01"}).json()
    inc, prop = r["incident"], r["proposal"]
    assert inc["id"] == "E01" and inc["type"] == "BLOCK_RESOURCE" and inc["date_from"] == "2027-02-02"
    assert prop["status"] == "pending" and prop["reason"] == {"type": "incident", "id": "E01",
                                                              "text": inc["description"]}
    [alert] = client.get("/alerts?status=open", headers=COORD).json()["items"]
    assert alert["type"] == "pending_validation" and alert["proposal_id"] == prop["id"]
    assert client.get("/participants/P001", headers=COORD).json()["appointments"][1]["date"] == "2027-02-02"

    out = client.post(f"/proposals/{prop['id']}/approve", headers=COORD, json={"profile": "min_changes"}).json()
    assert out["proposal"]["status"] == "approved" and out["proposal"]["resolved"]["profile"] == "min_changes"
    assert out["notifications"][0]["to"] == "P001" and "RM cerebral" in out["notifications"][0]["text"]
    ap002 = client.get("/participants/P001", headers=COORD).json()["appointments"][1]
    assert (ap002["date"], ap002["start"], ap002["proposal_id"]) == ("2027-02-04", "10:30", prop["id"])
    assert client.get("/alerts?status=open", headers=COORD).json()["items"] == []
    assert client.get("/incidents", headers=COORD).json()["items"][0]["status"] == "resolved"
    assert client.get("/notifications", headers=P001).json()["items"][0]["text"] == out["notifications"][0]["text"]
    hist = client.get("/changelog?participant=P001", headers=COORD).json()["items"]
    assert any(e["entity"] == {"type": "appointment", "id": "AP002"} for e in hist)

    again = client.post(f"/proposals/{prop['id']}/approve", headers=COORD, json={"profile": "min_changes"})
    assert again.status_code == 409 and again.json()["error"]["code"] == "proposal_not_pending"


def test_stale_proposal_is_refused(client, engine):
    p1 = client.post("/incidents", headers=COORD, json={"scenario": "E01"}).json()["proposal"]
    engine.result = feasible([move_ap002("2027-02-05", "09:00", "09:50")])
    p2 = client.post("/incidents", headers=COORD, json={"scenario": "E01"}).json()["proposal"]
    # si una cita es mou a mà (sense validar cap proposta), la proposta que la volia moure ja no s'hi pot aplicar
    client.put("/appointments/AP002", headers=COORD, json={"date": "2027-02-04", "start": "10:30", "end": "11:20"})
    r = client.post(f"/proposals/{p2['id']}/approve", headers=COORD, json={"profile": "min_changes"})
    assert r.status_code == 409 and r.json()["error"]["code"] == "proposal_stale"
    # i en validar-ne una altra, les que ja no es poden aplicar es tanquen soles
    client.post(f"/proposals/{p1['id']}/reject", headers=COORD, json={"reason": "no"})
    client.put("/appointments/AP002", headers=COORD, json={"date": "2027-02-02", "start": "09:00", "end": "09:50"})
    engine.result = feasible([move_ap002()])
    p3 = client.post("/incidents", headers=COORD, json={"scenario": "E01"}).json()["proposal"]
    assert client.post(f"/proposals/{p3['id']}/approve", headers=COORD, json={"profile": "min_changes"}).status_code == 200
    assert client.get(f"/proposals/{p2['id']}", headers=COORD).json()["status"] == "rejected"


def test_invalid_proposal_is_refused(client, engine):
    engine.result = feasible([move_ap002("2027-02-03", "09:00", "09:50")])  # RM01 no trabaja el 3/2
    prop = client.post("/incidents", headers=COORD, json={"scenario": "E01"}).json()["proposal"]
    r = client.post(f"/proposals/{prop['id']}/approve", headers=COORD, json={"profile": "min_changes"})
    assert r.status_code == 409 and r.json()["error"]["code"] == "proposal_invalid"
    assert {d["code"] for d in r.json()["error"]["details"]} == {"resource_unavailable"}
    assert client.get("/participants/P001", headers=COORD).json()["appointments"][1]["date"] == "2027-02-02"


def test_e06_infeasible(client, engine):
    engine.result = INFEASIBLE
    prop = client.post("/incidents", headers=COORD, json={"scenario": "E06"}).json()["proposal"]
    assert prop["feasible"] is False and prop["infeasibility"]["blocking"]["resources"] == ["PET01"]
    [alert] = client.get("/alerts", headers={"X-Role": "section:imatge"}).json()["items"]
    assert alert["type"] == "critical" and alert["priority"] == 1
    r = client.post(f"/proposals/{prop['id']}/approve", headers=COORD, json={"profile": "min_changes"})
    assert r.status_code == 409 and r.json()["error"]["code"] == "proposal_infeasible"
    rej = client.post(f"/proposals/{prop['id']}/reject", headers=COORD, json={"reason": "S'habiliten franges"})
    assert rej.json()["status"] == "rejected"


# ------------------------------------------------------------------ sol·licituds (E10)
def test_confirm_applies_directly(client):
    r = client.post("/requests", headers=P001, json={"type": "confirm", "appointment_id": "AP001"}).json()
    assert r["status"] == "resolved"


def test_e10_change_without_engine_reaches_inbox(client):
    r = client.post("/requests", headers=P001,
                    json={"type": "change", "appointment_id": "AP001", "message": "No puc dilluns"})
    assert r.status_code == 201 and r.json()["proposal_id"] is None and r.json()["status"] == "pending"
    assert [x["id"] for x in client.get("/requests?status=pending", headers=COORD).json()["items"]] == [r.json()["id"]]
    assert client.get("/notifications", headers=COORD).json()["items"][0]["to"] == "coord"
    assert client.get("/participants/P001", headers=P001).json()["appointments"][0]["date"] == "2027-02-01"


def test_e10_change_with_engine_and_approve(client, engine):
    req = client.post("/requests", headers=P001, json={"type": "change", "appointment_id": "AP002"}).json()
    assert req["proposal_id"] is None  # coordinació calcula les alternatives quan obre la sol·licitud
    req["proposal_id"] = client.post(f"/requests/{req['id']}/propose", headers=COORD).json()["id"]
    client.post(f"/proposals/{req['proposal_id']}/approve", headers=COORD, json={"profile": "min_changes"})
    assert client.get("/requests", headers=COORD).json()["items"][0]["status"] == "resolved"
    # el participant rep al xat que la seva sol·licitud s'ha resolt
    items = client.get("/participants/P001/messages", headers=P001).json()["items"]
    last = [x for x in items if x["from"] == "coord"][-1]
    assert last["kind"] == "message" and last["text"].startswith("Fet: hem canviat la cita de"), last["text"]


def test_rejected_request_tells_the_participant_why(client, engine):
    req = client.post("/requests", headers=P001, json={"type": "change", "appointment_id": "AP002"}).json()
    req["proposal_id"] = client.post(f"/requests/{req['id']}/propose", headers=COORD).json()["id"]
    client.post(f"/proposals/{req['proposal_id']}/reject", headers=COORD, json={"reason": "No hi ha cap altra hora de RM aquella setmana"})
    last = client.get("/participants/P001/messages", headers=P001).json()["items"][-1]
    assert last["from"] == "coord" and "no l'hem pogut atendre" in last["text"]
    assert "Motiu: No hi ha cap altra hora de RM aquella setmana." in last["text"]


def test_request_on_other_participant_appointment(client):
    r = client.post("/requests", headers={"X-Role": "participant:P002"},
                    json={"type": "change", "appointment_id": "AP001"})
    assert r.status_code == 404


# ------------------------------------------------------------------ planificació amb precalculat (pla B)
def test_plan_from_precalculated_scenario(client, tmp_path, monkeypatch):
    # El precalculado de este test es incompleto a propósito (solo A01): aquí se prueba el flujo del plan B,
    # no el validador, que lo rechazaría (ver test_invalid_proposal_is_refused).
    monkeypatch.setattr(planning, "violations", lambda conn, diff: [])
    (tmp_path / "scenarios").mkdir()
    create = {"participant_id": "P002", "visit_id": "S", "activity_id": "A01", "action": "create", "before": None,
              "after": {"date": "2027-02-03", "start": "09:00", "end": "09:30", "resource_ids": ["NEU01", "CON01"]}}
    scenario = feasible([create])
    scenario["alternatives"][0]["metrics"]["per_participant"] = [{"participant_id": "P002", "days": 1,
                                                                  "wait_min": 0, "d0": "2027-02-17"}]
    (tmp_path / "scenarios" / f"plan_{STUDY}.json").write_text(json.dumps(scenario))

    prop = client.post(f"/studies/{STUDY}/plan", headers=COORD, json={}).json()
    assert prop["reason"]["type"] == "initial_plan"
    client.post(f"/proposals/{prop['id']}/approve", headers=COORD, json={"profile": "min_changes"})
    p2 = client.get("/participants/P002", headers=COORD).json()
    assert p2["d0"] == "2027-02-17"
    assert [(a["id"], a["activity_id"], a["status"]) for a in p2["appointments"]] == [("AP003", "A01", "proposed")]


def test_demo_reset(client, engine):
    client.post("/incidents", headers=COORD, json={"scenario": "E01"})
    assert client.post("/demo/reset", headers=COORD).json() == {"ok": True}
    assert client.get("/proposals", headers=COORD).json()["items"] == []


# ------------------------------------------------------------------ el validador, única font dels avisos
def test_check_appointments_reports_only_new_violations(client):
    """POST /appointments/check valida l'agenda resultant sense desar res; els ids provisionals del frontend es
    mantenen a les infraccions."""
    assert client.post("/appointments/check", headers=COORD, json={"diff": []}).json() == {"ok": True, "violations": []}
    clash = {"action": "create", "appointment_id": "NOU-1", "participant_id": "P002", "visit_id": "S",
             "activity_id": "A05", "after": {"date": "2027-02-02", "start": "09:00", "end": "09:50",
                                              "resource_ids": ["RM01", "RM_SALA"], "provisional": True}}
    r = client.post("/appointments/check", headers=COORD, json={"diff": [clash]}).json()
    assert not r["ok"]
    assert any(v["code"] == "resource_overlap" and "NOU-1" in [v["appointment_id"], *v.get("related", [])]
               for v in r["violations"])  # un seguiment provisional també ocupa el recurs
    items = client.get("/appointments?from=2027-02-01&to=2027-02-28", headers=COORD).json()["items"]
    assert next(a for a in items if a["id"] == "AP002")["date"] == "2027-02-02"  # no s'ha desat res
    assert not any(a["id"] == "NOU-1" for a in items)
    ok = client.post("/appointments/check", headers=COORD, json={"diff": [move_ap002()]}).json()
    assert ok["ok"], ok["violations"]
    bad = client.post("/appointments/check", headers=COORD, json={"diff": [{"action": "move"}]})
    assert bad.status_code == 400
    assert client.post("/appointments/check", headers=P001, json={"diff": []}).status_code == 403


def test_availability_change_reports_what_the_validator_finds(client):
    """PUT /participants/{id}: affected_appointments són les cites futures que el validador marca fora de la
    nova disponibilitat (R09)."""
    body = {"availability": [{"weekday": w, "start": "12:00", "end": "14:00"} for w in range(1, 6)]}
    r = client.put("/participants/P001", headers=COORD, json=body).json()
    assert {a["id"] for a in r["affected_appointments"]} == {"AP001", "AP002"}  # 08:15 i 09:00, abans de les 12


# ------------------------------------------------------------------ propostes que queden obsoletes
def test_approving_retires_pending_proposals_that_no_longer_apply(client, engine):
    """Dues propostes sobre la mateixa cita (p. ex. tornar a proposar a Planificar): en validar-ne una, l'altra ja no
    es pot aplicar i es tanca sola, amb el seu avís; i validar-la dona 409."""
    first = client.post(f"/studies/{STUDY}/plan", headers=COORD, json={"participant_ids": ["P001"]}).json()
    second = client.post(f"/studies/{STUDY}/plan", headers=COORD, json={"participant_ids": ["P001"]}).json()
    assert first["reason"]["text"].endswith("(1 participant)")
    pending = lambda: {a["proposal_id"] for a in client.get("/alerts?status=open", headers=COORD).json()["items"]
                       if a["type"] == "pending_validation"}
    assert {first["id"], second["id"]} <= pending()

    r = client.post(f"/proposals/{second['id']}/approve", headers=COORD, json={"profile": "min_changes"})
    assert r.status_code == 200, r.json()
    old = client.get(f"/proposals/{first['id']}", headers=COORD).json()
    assert old["status"] == "rejected" and old["resolved"]["by"] == "system"
    assert old["resolved"]["reason"].startswith(f"Obsoleta després de validar {second['id']}")
    assert not {first["id"], second["id"]} & pending()

    # una proposta que encara es pot aplicar (d'una altra cita) no es toca
    engine.result = feasible([move_ap002(date="2027-02-04", start="12:00", end="12:50")
                              | {"before": {"date": "2027-02-04", "start": "10:30", "end": "11:20",
                                            "resource_ids": ["RM01", "RM_SALA"]}}])
    third = client.post(f"/studies/{STUDY}/plan", headers=COORD, json={"participant_ids": ["P001"]}).json()
    assert client.get(f"/proposals/{third['id']}", headers=COORD).json()["status"] == "pending"


def test_stale_detects_duplicated_creates(client):
    from backend.db.connection import connect
    conn = connect()
    dup = {"action": "create", "participant_id": "P001", "visit_id": "S", "activity_id": "A01",
           "after": {"date": "2027-02-10", "start": "09:00", "end": "09:30", "resource_ids": []}}
    assert "ja té A01" in planning.stale(conn, [dup])
    assert planning.stale(conn, [{**dup, "activity_id": "A02"}]) is None
    conn.close()


def test_withdrawn_participant_is_left_out_of_planning(client, engine):
    """Si la pantalla encara l'envia, qui ha retirat el consentiment no arriba al motor."""
    assert client.post("/participants/P003/withdraw", headers=COORD, json={}).status_code == 200
    client.post("/studies/NEURO-RUTA-02/plan", headers=COORD, json={"participant_ids": ["P002", "P003"]})
    assert engine.calls[-1][1]["participant_ids"] == ["P002"]
    client.post("/studies/NEURO-RUTA-02/plan", headers=COORD, json={})
    assert "P003" not in engine.calls[-1][1]["participant_ids"]
    r = client.post("/studies/NEURO-RUTA-02/plan", headers=COORD, json={"participant_ids": ["P003"]})
    assert r.status_code == 409 and r.json()["error"]["code"] == "no_participants"


def test_precalculated_plan_is_not_used_for_other_people(client, engine, monkeypatch):
    """Amb ASSAIGHUB_PRECALC=1, el pla precalculat (fet amb tothom) no val si algú ha retirat el consentiment."""
    monkeypatch.setenv("ASSAIGHUB_PRECALC", "1")
    assert client.post("/participants/P002/withdraw", headers=COORD, json={}).status_code == 200
    n = len(engine.calls)
    p = client.post("/studies/NEURO-RUTA-02/plan", headers=COORD, json={}).json()
    assert len(engine.calls) == n + 1  # ha anat al motor, no al precalculat
    assert "P002" not in engine.calls[-1][1]["participant_ids"]
    assert all(d["participant_id"] != "P002" for a in p["alternatives"] for d in a["diff"])


# ------------------------------------------------------------------ sol·licitud sense agenda vàlida
def _infeasible_request(client, engine):
    engine.result = INFEASIBLE
    req = client.post("/requests", headers=P001, json={"type": "change", "appointment_id": "AP002"}).json()
    p = client.post(f"/requests/{req['id']}/propose", headers=COORD).json()
    assert p["feasible"] is False
    return req, p


def _open_alert_for(client, proposal_id):
    return [a for a in client.get("/alerts?status=open", headers=COORD).json()["items"] if a.get("proposal_id") == proposal_id]


def test_infeasible_request_can_be_rejected(client, engine):
    req, p = _infeasible_request(client, engine)
    assert _open_alert_for(client, p["id"])
    assert client.post(f"/proposals/{p['id']}/reject", headers=COORD, json={"reason": "No hi ha cap altra data"}).status_code == 200
    assert not _open_alert_for(client, p["id"])
    assert next(r for r in client.get("/requests", headers=COORD).json()["items"] if r["id"] == req["id"])["status"] == "rejected"
    last = [x for x in client.get("/participants/P001/messages", headers=P001).json()["items"] if x["from"] == "coord"][-1]
    assert "no l'hem pogut atendre" in last["text"] and "No hi ha cap altra data" in last["text"]


def test_infeasible_request_is_recalculated_after_changing_the_participant(client, engine):
    req, old = _infeasible_request(client, engine)
    assert client.put("/participants/P001", headers=COORD, json={"d0_max": "2027-02-20"}).status_code == 200
    engine.result = feasible([move_ap002()])
    new = client.post(f"/requests/{req['id']}/propose", headers=COORD).json()
    assert new["feasible"] and new["id"] != old["id"]
    assert client.get(f"/proposals/{old['id']}", headers=COORD).json()["status"] == "rejected"
    assert not _open_alert_for(client, old["id"]) and _open_alert_for(client, new["id"])
    assert next(r for r in client.get("/requests", headers=COORD).json()["items"] if r["id"] == req["id"])["status"] == "pending"
    client.post(f"/proposals/{new['id']}/approve", headers=COORD, json={"profile": "min_changes"})
    assert not _open_alert_for(client, new["id"])
    last = [x for x in client.get("/participants/P001/messages", headers=P001).json()["items"] if x["from"] == "coord"][-1]
    assert last["text"].startswith("Fet: hem canviat")


def test_withdrawing_closes_the_participant_pending_request_and_alert(client, engine):
    req, p = _infeasible_request(client, engine)
    assert client.post("/participants/P001/withdraw", headers=COORD, json={}).status_code == 200
    assert client.get(f"/proposals/{p['id']}", headers=COORD).json()["status"] == "rejected"
    assert not _open_alert_for(client, p["id"])
    assert next(r for r in client.get("/requests", headers=COORD).json()["items"] if r["id"] == req["id"])["status"] == "rejected"


def test_chat_shows_the_appointment_as_it_was_when_requested(client, engine):
    """Després de moure la cita, el missatge del participant continua dient la data que demanava canviar."""
    before = next(a for a in client.get("/participants/P001", headers=P001).json()["appointments"] if a["id"] == "AP002")
    req = client.post("/requests", headers=P001, json={"type": "change", "appointment_id": "AP002"}).json()
    pid = client.post(f"/requests/{req['id']}/propose", headers=COORD).json()["id"]
    client.post(f"/proposals/{pid}/approve", headers=COORD, json={"profile": "min_changes"})
    after = next(a for a in client.get("/participants/P001", headers=P001).json()["appointments"] if a["id"] == "AP002")
    assert (after["date"], after["start"]) != (before["date"], before["start"])
    msg = next(x for x in client.get("/participants/P001/messages", headers=P001).json()["items"] if x["id"] == req["id"])
    assert (msg["appointment"]["date"], msg["appointment"]["start"]) == (before["date"], before["start"])
