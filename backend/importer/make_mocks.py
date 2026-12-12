"""Genera JSON d'exemple per al frontend (frontend/public/mock/).

    python backend/importer/make_mocks.py

Fan servir dades reals dels CSV (participants, finestres, cites inicials, incidències)
però les agendes, mètriques i alertes són INVENTADES per poder maquetar mentre el motor
no està llest. Tots els fitxers porten "_mock": true. Quan la API funcioni, el frontend
ha de llegir les mateixes formes des de la API.
"""
from __future__ import annotations

import json
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GEN = ROOT / "data" / "generated"
MOCK = ROOT / "frontend" / "public" / "mock"


def load(p: Path):
    return json.loads(p.read_text(encoding="utf-8"))


def write(name: str, data) -> None:
    MOCK.mkdir(parents=True, exist_ok=True)
    data = {"_mock": True, **data} if isinstance(data, dict) else {"_mock": True, "items": data}
    (MOCK / name).write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"  frontend/public/mock/{name}")


def d(s: str) -> date:
    return date.fromisoformat(s)


protocol = load(ROOT / "protocols" / "neuro-ruta-02_v2.1.json")
participants = load(GEN / "participants.json")["participants"]
ops = load(GEN / "operations.json")


def visit_windows(d0: date) -> list[dict]:
    return [
        {"visit_id": v["id"], "name": v["name"],
         "from": (d0 + timedelta(days=v["window"][0])).isoformat(),
         "to": (d0 + timedelta(days=v["window"][1])).isoformat()}
        for v in protocol["visits"]
    ]


# ---------------------------------------------------------------- estudis
write("studies.json", {"items": [
    {"id": "NEURO-RUTA-02", "name": "NEURO-RUTA 02", "protocol_version": "2.1",
     "sponsor": "Promotor fictici", "participants_total": 10,
     "participants_by_status": {"en_seleccio": 10}, "next_visit": "2027-02-01",
     "open_alerts": 3},
]})

# ---------------------------------------------------------------- participants
# Dies a l'hospital: valors inventats per maquetar el gràfic d'equitat (conjunt vs seqüencial)
fake_joint = [3, 3, 4, 3, 3, 4, 3, 3, 4, 3]
fake_seq = [2, 2, 3, 3, 3, 4, 4, 5, 5, 5]
items = []
for i, p in enumerate(participants):
    items.append({
        "id": p["id"],
        "status": p["status"],
        "d0_preferred": p["d0_preferred"],
        "d0_range": [p["d0_min"], p["d0_max"]],
        "current_visit": "S",
        "tau": p["attributes"]["accepta_tau"] and p["attributes"]["elegible_tau"],
        "next_appointment": {"date": "2027-02-01", "start": "09:00", "activity": "A01"} if p["id"] == "P001" else None,
        "alerts": 1 if p["id"] in ("P001", "P002") else 0,
        "days_in_hospital_selection_baseline": {"joint": fake_joint[i], "sequential": fake_seq[i]},
    })
write("participants.json", {"study_id": "NEURO-RUTA-02", "items": items})

# ---------------------------------------------------------------- ruta de P001
p1 = next(p for p in participants if p["id"] == "P001")
real = [a for a in ops["appointments"] if a["participant_id"] == "P001"]
fake = [  # cites inventades, només per maquetar la línia temporal
    ("M01", "S", "A03", "2027-02-01", "09:40", "10:10", ["INF01", "BOX01"]),
    ("M02", "S", "A02", "2027-02-01", "10:20", "11:05", ["NEU01", "CON01"]),
    ("M03", "S", "A06", "2027-02-03", "08:00", "10:00", ["PET01", "PET_SALA"]),
    ("M04", "S", "A04", "2027-02-04", "09:00", "10:15", ["NPS02", "NPSALA01"]),
    ("M05", "S", "A07", "2027-02-05", "08:00", "10:00", ["PET01", "PET_SALA"]),
    ("M06", "S", "A08", "2027-02-05", "10:30", "10:50", ["NEU02", "CON01"]),
    ("M07", "S", "A10", "2027-02-05", "11:00", "11:20", ["NEU02", "CON01"]),
    ("M08", "B", "A03", "2027-02-15", "08:00", "08:30", ["INF01", "BOX01"]),
    ("M09", "B", "A02", "2027-02-15", "08:40", "09:25", ["NEU01", "CON01"]),
    ("M10", "B", "A08", "2027-02-15", "09:35", "09:55", ["NEU01", "CON01"]),
    ("M11", "B", "A09", "2027-02-15", "10:05", "12:05", ["INF02", "CAD01"]),
    ("M12", "B", "A04", "2027-02-16", "09:00", "10:15", ["NPS02", "NPSALA01"]),
    ("M13", "B", "A10", "2027-02-16", "10:30", "10:50", ["NEU01", "CON02"]),
]
appts = real + [
    {"id": i, "participant_id": "P001", "visit_id": v, "activity_id": a, "date": dt,
     "start": s, "end": e, "resource_ids": r, "status": "proposed", "provisional": False}
    for (i, v, a, dt, s, e, r) in fake
]
write("route_P001.json", {
    "participant": p1,
    "d0": p1["d0_preferred"],
    "windows": visit_windows(d(p1["d0_preferred"])),
    "appointments": appts,
    "follow_up": [{"visit_id": v, "status": "provisional"} for v in ["W4", "W8", "W12", "W16", "W20", "W24"]],
    "pending_results": [{"activity_id": "A05", "available_at": "2027-02-03T08:00"}],
    "clinical_demo": [r for r in ops["clinical_demo"] if r["participant_id"] == "P001"],
})

# ---------------------------------------------------------------- propostes
write("proposal_E01.json", {
    "id": "PR-012",
    "reason": {"type": "incident", "id": "E01", "text": "Avaria RM01 el 2027-02-02 de 09:00 a 13:00"},
    "status": "pending",
    "feasible": True,
    "alternatives": [
        {"profile": "min_changes", "label": "Menys canvis",
         "metrics": {"changed": 1, "participants_affected": 1, "max_days": 5, "avg_wait_min": 35, "in_window_pct": 100},
         "diff": [{"appointment": "AP002", "action": "move",
                   "before": {"date": "2027-02-02", "start": "09:00", "end": "09:50", "resources": ["RM01", "RM_SALA"]},
                   "after": {"date": "2027-02-04", "start": "10:30", "end": "11:20", "resources": ["RM01", "RM_SALA"]}}]},
        {"profile": "earliest", "label": "El més aviat possible",
         "metrics": {"changed": 2, "participants_affected": 1, "max_days": 5, "avg_wait_min": 20, "in_window_pct": 100},
         "diff": [{"appointment": "AP002", "action": "move",
                   "before": {"date": "2027-02-02", "start": "09:00", "end": "09:50", "resources": ["RM01", "RM_SALA"]},
                   "after": {"date": "2027-02-02", "start": "13:00", "end": "13:50", "resources": ["RM01", "RM_SALA"]}}]},
        {"profile": "min_days", "label": "Menys dies a l'hospital",
         "metrics": {"changed": 3, "participants_affected": 2, "max_days": 4, "avg_wait_min": 45, "in_window_pct": 100},
         "diff": []},
    ],
    "infeasibility": None,
})
write("proposal_E06.json", {
    "id": "PR-013",
    "reason": {"type": "incident", "id": "E06", "text": "Totes les franges PET bloquejades de l'1 de febrer al 31 de març"},
    "status": "pending",
    "feasible": False,
    "alternatives": [],
    "infeasibility": {
        "cause": "No hi ha cap franja de PET dins de les finestres de selecció. El PET amiloide (A06) és obligatori a S.",
        "blocking": {"resources": ["PET01", "PET_SALA"], "rules": ["R02-window-S", "R04-results"]},
        "affected": [p["id"] for p in participants],
        "suggestions": ["Habilitar franges extraordinàries de PET", "Valorar un altre equip PET autoritzat"],
    },
})

# ---------------------------------------------------------------- alertes, sol·licituds, notificacions
write("alerts.json", {"items": [
    {"id": "AL-1", "type": "critica", "priority": 1, "title": "No hi ha agenda vàlida per al PET (E06)",
     "cause": "PET bloquejat de l'1/2 al 31/3", "affected": ["P001", "P002", "P003"], "proposal_id": "PR-013", "status": "open"},
    {"id": "AL-2", "type": "pendent_validacio", "priority": 2, "title": "Proposta per l'avaria de la RM (E01)",
     "cause": "RM01 fora de servei el 2/2", "affected": ["P001"], "proposal_id": "PR-012", "status": "open"},
    {"id": "AL-3", "type": "preventiva", "priority": 3, "title": "Capacitat de PET justa al febrer",
     "cause": "Demanda de selecció propera a les franges lliures", "affected": [], "status": "open"},
    {"id": "AL-4", "type": "preventiva", "priority": 4, "title": "Disponibilitat de març sense actualitzar (Neuropsicologia)",
     "cause": "E08", "affected": [], "status": "open"},
]})
write("requests.json", {"items": [
    {"id": "SOL-1", "participant_id": "P001", "type": "change", "appointment_id": "AP001",
     "message": "No puc venir dilluns al matí, podria ser un altre dia?", "created_at": "2027-01-31T18:20", "status": "pending"},
]})
write("notifications.json", {"items": [
    {"to": "P001", "channel": "sms", "text": "AssaigHub: recordatori de la cita de dilluns 1/2 a les 09:00 (Consulta 1, edifici A).", "at": "2027-01-31T10:00"},
]})
print("Fet.")
