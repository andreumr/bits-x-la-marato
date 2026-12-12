"""Precalcula els escenaris de la demo (pla B) seguint el mateix guió que la presentació.

    python -m backend.engine.precalc        (o: make precalc)

1. base de dades nova; 2. planificació conjunta -> plan_NEURO-RUTA-02.json; 3. es valida el perfil recomanat;
4. cada incidència E01…E06 sobre aquest estat -> E0x.json (són independents);
5. es valida E01 (perfil recomanat), com al guió;
6. sol·licitud de canvi de P001 sobre AP001 (E10) -> request_AP001.json.
Amb ASSAIGHUB_PRECALC=1 la API fa servir aquests fitxers en lloc de resoldre en directe.
Si a la demo es valida un altre perfil o es canvia l'ordre, un precalculat pot deixar de quadrar:
aleshores la API el descarta i calcula en directe.
"""
from __future__ import annotations

import json
import os
import tempfile
import time
from pathlib import Path

from backend.db.connection import ROOT

OUT = ROOT / "data" / "scenarios"


def main() -> None:
    tmp = Path(tempfile.mkdtemp()) / "precalc.db"
    os.environ["ASSAIGHUB_DB"] = str(tmp)
    os.environ.pop("ASSAIGHUB_PRECALC", None)
    from fastapi.testclient import TestClient

    from backend.api.main import app
    from backend.db.seed import reset

    reset(tmp)
    OUT.mkdir(parents=True, exist_ok=True)
    coord = {"X-Role": "coord"}
    c = TestClient(app)

    def save(name: str, proposal: dict, seconds: float) -> None:
        core = {k: proposal[k] for k in ("feasible", "alternatives", "infeasibility")}
        (OUT / f"{name}.json").write_text(json.dumps(core, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"  data/scenarios/{name}.json  feasible={proposal['feasible']}  ({seconds:.0f} s)")

    t = time.time()
    plan = c.post("/studies/NEURO-RUTA-02/plan", headers=coord, json={}).json()
    save("plan_NEURO-RUTA-02", plan, time.time() - t)
    rec = next(a["profile"] for a in plan["alternatives"] if a["recommended"])
    r = c.post(f"/proposals/{plan['id']}/approve", headers=coord, json={"profile": rec})
    r.raise_for_status()

    proposals = {}
    for sc in ["E01", "E02", "E03", "E04", "E05", "E06"]:
        t = time.time()
        r = c.post("/incidents", headers=coord, json={"scenario": sc})
        r.raise_for_status()
        proposals[sc] = r.json()["proposal"]
        save(sc, proposals[sc], time.time() - t)

    # Guió: E01 es valida abans de la sol·licitud del participant (E10)
    rec = next(a["profile"] for a in proposals["E01"]["alternatives"] if a["recommended"])
    c.post(f"/proposals/{proposals['E01']['id']}/approve", headers=coord, json={"profile": rec}).raise_for_status()

    t = time.time()
    req = c.post("/requests", headers={"X-Role": "participant:P001"},
                 json={"type": "change", "appointment_id": "AP001", "message": "No puc venir aquest dia"}).json()
    save("request_AP001", c.get(f"/proposals/{req['proposal_id']}", headers=coord).json(), time.time() - t)


if __name__ == "__main__":
    main()
