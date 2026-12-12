"""Planificació en segon pla amb progrés (POST …/plan?async=true, GET /jobs/{id}, POST /jobs/{id}/stop)."""
import threading
import time

import pytest
from fastapi.testclient import TestClient

from backend.api import planning
from backend.db.seed import reset
from backend.engine import solver
from backend.engine.progress import Progress

COORD = {"X-Role": "coord"}
OK = {"feasible": True, "infeasibility": None, "warnings": [], "alternatives": [
    {"profile": "min_changes", "label": "Menys canvis", "recommended": True,
     "metrics": {"changed": 0, "per_participant": []}, "diff": [], "validation": {"ok": True}}]}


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
def slow_engine(monkeypatch):
    """Motor fals: dues etapes, una solució, i espera fins que el paren (o 5 s)."""
    started = threading.Event()

    def fake(state, reason, progress=None, **kw):
        progress.expect(2)
        progress.stage("days", "Perfil «Menys canvis»: triant els dies")
        progress.solution({"max_days": 6, "total_days": 40, "changes": 0})
        started.set()
        for _ in range(500):
            if progress.stopping:
                break
            time.sleep(0.01)
        progress.stage("validate", "Perfil «Menys canvis»: validador")
        return {**OK, "stopped": progress.stopping}
    monkeypatch.setattr(solver, "propose", fake)
    return started


def wait(c, job_id, until=("done", "failed", "cancelled"), timeout=10):
    t = time.time()
    while time.time() - t < timeout:
        j = c.get(f"/jobs/{job_id}", headers=COORD).json()
        if j["status"] in until:
            return j
        time.sleep(0.02)
    raise AssertionError(f"el job no acaba: {j}")


def test_async_plan_reports_progress_and_can_be_stopped(client, slow_engine):
    r = client.post("/studies/NEURO-RUTA-02/plan?async=true", headers=COORD, json={})
    assert r.status_code == 202
    job = r.json()
    assert job["id"].startswith("JOB-") and job["kind"] == "plan" and job["status"] in ("queued", "running")
    assert slow_engine.wait(5)
    running = client.get(f"/jobs/{job['id']}", headers=COORD).json()
    assert running["status"] == "running" and running["feasible_found"] is True
    assert running["stage"] == {"id": "days", "label": "Perfil «Menys canvis»: triant els dies", "step": 1, "of": 2}
    assert running["current"] == {"max_days": 6, "total_days": 40, "changes": 0}
    assert "proposal" not in running
    assert [j["id"] for j in client.get("/jobs?status=running", headers=COORD).json()["items"]] == [job["id"]]

    stopped = client.post(f"/jobs/{job['id']}/stop", headers=COORD).json()
    assert stopped["stopping"] is True
    done = wait(client, job["id"])
    assert done["status"] == "done" and done["stage"]["step"] == 2
    prop = done["proposal"]
    assert prop["id"].startswith("PR-") and prop["stopped"] is True
    assert client.get(f"/proposals/{prop['id']}", headers=COORD).json()["status"] == "pending"
    assert client.post(f"/jobs/{job['id']}/stop", headers=COORD).status_code == 409


def test_fast_results_come_back_finished(client, monkeypatch):
    """Si el resultat és immediat (p. ex. un precalculat), la primera resposta ja porta la proposta."""
    monkeypatch.setattr(solver, "propose", lambda state, reason, **kw: dict(OK))
    job = client.post("/plan?async=true", headers=COORD, json={}).json()
    assert job["status"] == "done" and job["proposal"]["reason"]["type"] == "initial_plan"


def test_checks_fail_before_the_job_and_engine_errors_reach_the_job(client, monkeypatch):
    assert client.post("/studies/NOPE/plan?async=true", headers=COORD, json={}).status_code == 404
    r = client.post("/studies/NEURO-RUTA-02/plan?async=true", headers=COORD, json={"participant_ids": ["X9"]})
    assert r.status_code == 400  # comprovacions a la petició: errors immediats, com sense async

    def broken(state, reason, **kw):
        raise NotImplementedError  # i sense precalculat: engine_unavailable
    monkeypatch.setattr(solver, "propose", broken)
    job = client.post("/studies/NEURO-RUTA-02/plan?async=true", headers=COORD, json={}).json()
    failed = wait(client, job["id"])
    assert failed["status"] == "failed" and failed["error"]["code"] == "engine_unavailable"
    assert client.get("/jobs/JOB-999", headers=COORD).status_code == 404
    assert client.get(f"/jobs/{job['id']}", headers={"X-Role": "participant:P001"}).status_code == 403


def test_one_plan_at_a_time_and_a_queued_one_can_be_cancelled(client, slow_engine):
    first = client.post("/studies/NEURO-RUTA-02/plan?async=true", headers=COORD, json={}).json()
    assert slow_engine.wait(5)
    second = client.post("/studies/NEURO-RUTA-02/plan?async=true", headers=COORD, json={}).json()
    assert second["status"] == "queued"
    client.post(f"/jobs/{second['id']}/stop", headers=COORD)
    client.post(f"/jobs/{first['id']}/stop", headers=COORD)
    assert wait(client, first["id"])["status"] == "done"
    assert wait(client, second["id"])["status"] == "cancelled"


def test_progress_object():
    p = Progress()
    p.expect(3)
    p.stage("a", "A")
    p.solution({"max_days": 5})
    s = p.snapshot()
    assert s["stage"]["step"] == 1 and s["stage"]["of"] == 3 and s["feasible_found"] and s["current"] == {"max_days": 5}
    p.stage("b", "B")
    assert p.snapshot()["current"] == {}  # les mètriques són de l'etapa en curs
    for _ in range(4):
        p.stage("c", "C")
    assert p.snapshot()["stage"]["of"] == 6  # si n'hi ha més de les previstes, el total creix
    p.stop()
    assert p.snapshot()["stopping"] is True
