"""Genera els JSON d'exemple del frontend (frontend/public/mock/), un per crida de docs/contracte-api.md.

    python backend/importer/make_mocks.py

Fan servir dades reals dels CSV (participants, recursos, franges, cites inicials, incidències),
però les agendes planificades, les mètriques i les alertes són INVENTADES per poder maquetar
mentre el motor no està llest. Tots els fitxers porten "_mock": true.

Estat que representen: el pla inicial (PR-011) ja està validat, i hi ha pendents
les propostes d'E01 (PR-012), E06 (PR-013) i E10 (PR-014). "Avui" és 2027-01-31.

Si una forma canvia, es canvia a docs/contracte-api.md i aquí, al mateix commit.
"""
from __future__ import annotations

import json
from datetime import date, datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GEN = ROOT / "data" / "generated"
MOCK = ROOT / "frontend" / "public" / "mock"

STUDY = "NEURO-RUTA-02"
TODAY = "2027-01-31"
WEEK = ("2027-02-01", "2027-02-07")


def load(p: Path):
    return json.loads(p.read_text(encoding="utf-8"))


def write(name: str, data) -> None:
    data = {"_mock": True, **data} if isinstance(data, dict) else {"_mock": True, "items": data}
    (MOCK / name).write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"  frontend/public/mock/{name}")


def d(s: str) -> date:
    return date.fromisoformat(s)


def minutes(hhmm: str) -> int:
    h, m = hhmm.split(":")
    return int(h) * 60 + int(m)


protocol = load(ROOT / "protocols" / "neuro-ruta-02_v2.1.json")
catalog = load(GEN / "catalog.json")
participants = load(GEN / "participants.json")["participants"]
ops = load(GEN / "operations.json")

ACTIVITY = {a["id"]: a for a in protocol["activities"]}
VISIT = {v["id"]: v for v in protocol["visits"]}
RESOURCE = {r["id"]: r for r in catalog["resources"]}
TAU = {p["id"]: p["attributes"]["accepta_tau"] and p["attributes"]["elegible_tau"] for p in participants}


def appointment(id_, pid, visit, act, dt, start, end, res, status="confirmed", provisional=False) -> dict:
    """Objecte Appointment del contracte (secció 3)."""
    room = RESOURCE[res[-1]]
    return {
        "id": id_, "participant_id": pid, "visit_id": visit,
        "activity_id": act, "activity_name": ACTIVITY[act]["name"],
        "date": dt, "start": start, "end": end, "resource_ids": res,
        "location": {"building": room["building"], "room": room["name"]},
        "status": status, "provisional": provisional,
    }


def slot(a: dict) -> dict:
    return {"date": a["date"], "start": a["start"], "end": a["end"], "resource_ids": a["resource_ids"]}


# ----------------------------------------------------------------------------- agenda inventada
# Plantilla de selecció i basal relativa a D0 (dies, inici, fi, recursos). INVENTADA, no validada pel motor.
TEMPLATE = [
    ("S", "A01", -14, "09:00", "09:30", ["NEU01", "CON01"]),
    ("S", "A03", -14, "09:40", "10:10", ["INF01", "BOX01"]),
    ("S", "A02", -14, "10:20", "11:05", ["NEU01", "CON01"]),
    ("S", "A05", -13, "09:00", "09:50", ["RM01", "RM_SALA"]),
    ("S", "A06", -12, "08:00", "10:00", ["PET01", "PET_SALA"]),
    ("S", "A04", -11, "09:00", "10:15", ["NPS02", "NPSALA01"]),
    ("S", "A07", -10, "08:00", "10:00", ["PET01", "PET_SALA"]),
    ("S", "A08", -10, "10:30", "10:50", ["NEU02", "CON01"]),
    ("S", "A10", -10, "11:00", "11:20", ["NEU02", "CON01"]),
    ("B", "A03", 0, "08:00", "08:30", ["INF01", "BOX01"]),
    ("B", "A02", 0, "08:40", "09:25", ["NEU01", "CON01"]),
    ("B", "A08", 0, "09:35", "09:55", ["NEU01", "CON01"]),
    ("B", "A09", 0, "10:05", "12:05", ["INF02", "CAD01"]),
    ("B", "A04", 1, "09:00", "10:15", ["NPS02", "NPSALA01"]),
    ("B", "A10", 1, "10:30", "10:50", ["NEU01", "CON02"]),
]
FOLLOW_UP = ["W4", "W8", "W12", "W16", "W20", "W24"]
REAL = {(a["participant_id"], a["activity_id"], "S"): a for a in ops["appointments"]}  # AP001, AP002 de P001

planned: dict[str, list[dict]] = {}
for i, p in enumerate(participants):
    pid, d0 = p["id"], d(p["d0_preferred"])
    items, n = [], 0
    for visit, act, off, s, e, res in TEMPLATE:
        if act == "A07" and not TAU[pid]:
            continue
        if act == "A04" and visit == "S" and i % 2:  # els senars fan la NPS el mateix dia que el PET amiloide
            off, s, e = -12, "10:30", "11:45"
        real = REAL.get((pid, act, visit))
        if real:
            items.append(appointment(real["id"], pid, visit, act, real["date"], real["start"], real["end"],
                                     real["resource_ids"], status="confirmed"))
            continue
        n += 1
        items.append(appointment(f"AP{(i + 1) * 100 + n}", pid, visit, act, (d0 + timedelta(days=off)).isoformat(),
                                 s, e, res, status="confirmed"))
    for k, w in enumerate(FOLLOW_UP):  # seguiments provisionals al mig de la finestra
        lo, hi = VISIT[w]["window"]
        items.append(appointment(f"AP{(i + 1) * 100 + 50 + k}", pid, w, "A02",
                                 (d0 + timedelta(days=(lo + hi) // 2)).isoformat(), "09:00", "09:45",
                                 ["NEU01", "CON01"], status="proposed", provisional=True))
    planned[pid] = items

by_id = {a["id"]: a for items in planned.values() for a in items}


def days_in_hospital(pid: str, visits=("S", "B")) -> int:
    return len({a["date"] for a in planned[pid] if a["visit_id"] in visits})


def wait_min(pid: str) -> int:
    """Minuts d'espera entre activitats del mateix dia (S i B)."""
    total, by_day = 0, {}
    for a in planned[pid]:
        if a["visit_id"] in ("S", "B"):
            by_day.setdefault(a["date"], []).append(a)
    for day in by_day.values():
        day.sort(key=lambda a: a["start"])
        total += sum(minutes(b["start"]) - minutes(a["end"]) for a, b in zip(day, day[1:]))
    return total


def per_participant() -> list[dict]:
    return [{"participant_id": p["id"], "days": days_in_hospital(p["id"]), "wait_min": wait_min(p["id"]),
             "d0": p["d0_preferred"]} for p in participants]


def metrics(changed: int, affected: int, resources: int, **override) -> dict:
    pp = per_participant()
    days = [x["days"] for x in pp]
    m = {"changed": changed, "participants_affected": affected, "resources_affected": resources,
         "max_days": max(days), "avg_days": round(sum(days) / len(days), 1), "total_days": sum(days),
         "avg_wait_min": round(sum(x["wait_min"] for x in pp) / len(pp)),
         "in_window_pct": 100, "max_d0_deviation_days": 0, "per_participant": pp}
    m.update(override)
    return m


def move(a: dict, dt: str, start: str, end: str, res: list[str] | None = None) -> dict:
    return {"appointment_id": a["id"], "participant_id": a["participant_id"], "visit_id": a["visit_id"],
            "activity_id": a["activity_id"],
            "action": "move", "before": slot(a),
            "after": {"date": dt, "start": start, "end": end, "resource_ids": res or a["resource_ids"]}}


def summary(proposal: dict) -> dict:
    """Proposta resumida per a GET /proposals: sense diff ni per_participant."""
    out = {k: v for k, v in proposal.items() if k != "_mock"}
    out["alternatives"] = [
        {**{k: v for k, v in alt.items() if k != "diff"},
         "metrics": {k: v for k, v in alt["metrics"].items() if k != "per_participant"}}
        for alt in proposal["alternatives"]
    ]
    return out


for f in MOCK.glob("*.json"):  # els fitxers antics no han de quedar-se
    f.unlink()
MOCK.mkdir(parents=True, exist_ok=True)

# ----------------------------------------------------------------------------- general
SECTIONS = sorted({r["section"] for r in catalog["resources"]})
write("meta.json", {
    "today": TODAY,
    "roles": [{"id": "coord", "label": "Coordinació"}]
    + [{"id": f"section:{s}", "label": f"Secció · {s.capitalize()}"} for s in SECTIONS]
    + [{"id": f"participant:{p['id']}", "label": f"Participant · {p['id']}"} for p in participants],
})

# ----------------------------------------------------------------------------- C2 · estudis
write("studies.json", {"items": [
    {"id": STUDY, "name": protocol["name"], "sponsor": protocol["sponsor"], "protocol_version": protocol["version"],
     "status": "active", "participants_total": len(participants),
     "participants_by_status": {"screening": len(participants)}, "next_visit": "2027-02-01", "open_alerts": 4},
]})
write("study_created.json", {
    "id": "MEMO-LITE", "name": "MEMO-LITE", "sponsor": "Promotor fictici 2", "protocol_version": None,
    "status": "draft", "participants_total": 0, "participants_by_status": {}, "next_visit": None, "open_alerts": 0,
})

# ----------------------------------------------------------------------------- C3 · assistent de protocol
write("protocol.json", protocol)
write("resource_groups.json", {"items": [
    {**g, "resources": [r["id"] for r in catalog["resources"] if r["group_id"] == g["id"]]}
    for g in catalog["resource_groups"]
]})
write("protocol_draft_saved.json", {"version": "draft", "saved_at": "2027-01-31T10:15"})
write("protocol_validate_ok.json", {
    "ok": True,
    "checks": [{"level": "warning", "code": "tight_window", "text": "La finestra de B (D0-2..D0+2) és de només 5 dies.",
                "refs": ["R02-window-B"]}],
    "test_route": {"feasible": True, "appointments": [
        {**a, "id": f"TEST{n + 1:02d}", "participant_id": "TEST", "status": "proposed"}
        for n, a in enumerate(x for x in planned["P001"] if x["visit_id"] in ("S", "B"))
    ]},
})
write("protocol_validate_errors.json", {
    "ok": False,
    "checks": [
        {"level": "error", "code": "order_cycle", "text": "Cicle a les regles d'ordre: A02 abans d'A03 i A03 abans d'A02.",
         "refs": ["R03a", "R03x"]},
        {"level": "error", "code": "optional_without_condition", "text": "A07 és opcional (O) a S però no té condició.",
         "refs": ["A07"]},
        {"level": "warning", "code": "tight_window", "text": "La finestra de B (D0-2..D0+2) és de només 5 dies.",
         "refs": ["R02-window-B"]},
    ],
    "test_route": None,
})
write("protocol_published.json", {"version": "2.2", "published_at": "2027-01-31T10:30"})

# ----------------------------------------------------------------------------- C4 · participants i pla inicial
items = []
for p in participants:
    first = min((a for a in planned[p["id"]] if a["date"] >= TODAY), key=lambda a: (a["date"], a["start"]))
    items.append({
        "id": p["id"], "status": "screening", "d0_preferred": p["d0_preferred"],
        "d0_range": [p["d0_min"], p["d0_max"]], "d0": p["d0_preferred"], "current_visit": "S",
        "next_appointment": first, "alerts": 1 if p["id"] == "P001" else 0,
        "days_in_hospital": days_in_hospital(p["id"]),
    })
write("participants.json", {"study_id": STUDY, "items": items})

real_ids = {a["id"] for a in ops["appointments"]}
plan_diff = [
    {"appointment_id": None, "participant_id": a["participant_id"], "visit_id": a["visit_id"],
     "activity_id": a["activity_id"], "action": "create", "before": None,
     "after": {**slot(a), "provisional": True} if a["provisional"] else slot(a)}
    for items_ in planned.values() for a in items_ if a["id"] not in real_ids
]
proposal_plan = {
    "id": "PR-011", "created_at": "2027-01-31T09:00",
    "reason": {"type": "initial_plan", "id": None, "text": "Planificació conjunta de selecció i basal (10 participants)"},
    "status": "pending", "feasible": True,
    "alternatives": [
        {"profile": "min_days", "label": "Menys dies a l'hospital", "recommended": True,
         "metrics": metrics(0, 10, 18), "diff": plan_diff},
        {"profile": "earliest", "label": "El més aviat possible", "recommended": False,
         "metrics": metrics(0, 10, 18, max_days=8, avg_days=7.4, total_days=74, avg_wait_min=25), "diff": plan_diff},
    ],
    "infeasibility": None, "resolved": None,
}
write("proposal_plan.json", proposal_plan)

# ----------------------------------------------------------------------------- C5 / P1 · ruta de P001
p1 = next(p for p in participants if p["id"] == "P001")
d0 = d(p1["d0_preferred"])
windows = [{"visit_id": v["id"], "name": v["name"],
            "from": (d0 + timedelta(days=v["window"][0])).isoformat(),
            "to": (d0 + timedelta(days=v["window"][1])).isoformat(),
            "status": "scheduled" if v["id"] in ("S", "B") else "pending"}
           for v in protocol["visits"]]
sol1 = {"id": "SOL-1", "participant_id": "P001", "type": "change", "appointment_id": "AP001",
        "message": "No puc venir dilluns al matí, podria ser un altre dia?", "created_at": "2027-01-31T18:20",
        "status": "pending", "proposal_id": "PR-014"}
changelog = [
    {"id": "LOG-1", "at": "2027-01-31T09:30", "actor": "coord", "role": "coord",
     "entity": {"type": "proposal", "id": "PR-011"}, "before": None, "after": {"status": "approved", "profile": "min_days"},
     "reason": "Planificació conjunta inicial", "validation": "approved", "proposal_id": "PR-011"},
    {"id": "LOG-2", "at": "2027-01-31T18:20", "actor": "P001", "role": "participant",
     "entity": {"type": "request", "id": "SOL-1"}, "before": None, "after": {"type": "change", "appointment_id": "AP001"},
     "reason": "Sol·licitud de canvi des del mòbil", "validation": "pending", "proposal_id": "PR-014"},
]
route = {
    "participant": {**p1, "status": "screening"}, "d0": p1["d0_preferred"], "windows": windows,
    "appointments": planned["P001"],
    "pending_results": [{"activity_id": "A05", "available_at": "2027-02-03T08:00"},
                        {"activity_id": "A06", "available_at": "2027-02-04T08:00"}],
    "requests": [sol1],
    "history": [c for c in changelog],
}
write("participant_P001.json", route)
# Vista del rol participant: sense historial (contracte, C5 / P1)
write("participant_P001_self.json", {k: v for k, v in route.items() if k != "history"})

# ----------------------------------------------------------------------------- C6 / R1 · recursos i agenda
write("resources.json", {"items": catalog["resources"]})
cal = []
for r in catalog["resources"]:
    slots = [s for s in catalog["calendar_slots"] if s["resource_id"] == r["id"] and WEEK[0] <= s["date"] <= WEEK[1]]
    occ = {}
    for s in slots:
        dur = minutes(s["end"]) - minutes(s["start"])
        tot, used = occ.get(s["date"], (0, 0))
        occ[s["date"]] = (tot + dur, used + (dur if s["status"] != "FREE" else 0))
    cal.append({
        "id": r["id"], "name": r["name"], "group_id": r["group_id"], "building": r["building"],
        "slots": [{"date": s["date"], "start": s["start"], "end": s["end"], "status": s["status"],
                   "appointment_id": s["reference"],
                   "participant_id": by_id[s["reference"]]["participant_id"] if s["reference"] in by_id else None}
                  for s in slots],
        "occupancy": [{"date": dt, "pct": round(100 * u / t) if t else 0} for dt, (t, u) in sorted(occ.items())],
    })
write("resources_calendar.json", {"from": WEEK[0], "to": WEEK[1], "resources": cal})

nps = next(a for a in planned["P001"] if a["activity_id"] == "A04" and a["visit_id"] == "S")
write("slots_dry_run.json", {"affected_appointments": [nps], "requires_validation": True})
write("slots_saved.json", {"saved": False, "proposal_id": "PR-015"})

# ----------------------------------------------------------------------------- C7 · propostes
ap002 = by_id["AP002"]
E01 = next(i for i in ops["incidents"] if i["id"] == "E01")
E06 = next(i for i in ops["incidents"] if i["id"] == "E06")


def incident(i: dict) -> dict:
    period = (i["period"] or "").split("/")
    return {"id": i["id"], "type": i["type"], "target_id": i["target_id"],
            "date_from": period[0] or None, "date_to": period[-1] or None,
            "start": i["start"], "end": i["end"], "description": i["description"], "status": "pending_validation"}


proposal_e01 = {
    "id": "PR-012", "created_at": "2027-02-01T12:05",
    "reason": {"type": "incident", "id": "E01", "text": "Avaria RM01 el 2027-02-02 de 09:00 a 13:00"},
    "status": "pending", "feasible": True,
    "alternatives": [
        {"profile": "min_days", "label": "Menys dies a l'hospital", "recommended": True,
         "metrics": metrics(1, 1, 2, total_days=sum(x["days"] for x in per_participant()) - 1,
                            avg_days=round((sum(x["days"] for x in per_participant()) - 1) / len(participants), 1),
                            per_participant=[{**x, "days": x["days"] - 1} if x["participant_id"] == "P001" else x
                                             for x in per_participant()]),
         "diff": [move(ap002, "2027-02-03", "10:20", "11:10")]},
        {"profile": "earliest", "label": "El més aviat possible", "recommended": False,
         "metrics": metrics(1, 1, 2), "diff": [move(ap002, "2027-02-02", "13:00", "13:50")]},
        {"profile": "min_changes", "label": "Menys canvis", "recommended": False,
         "metrics": metrics(1, 1, 2), "diff": [move(ap002, "2027-02-04", "10:30", "11:20")]},
    ],
    "infeasibility": None, "resolved": None,
}
proposal_e06 = {
    "id": "PR-013", "created_at": "2027-02-01T08:05",
    "reason": {"type": "incident", "id": "E06", "text": "Totes les franges PET bloquejades de l'1 de febrer al 31 de març"},
    "status": "pending", "feasible": False, "alternatives": [],
    "infeasibility": {
        "cause": "No hi ha cap franja de PET dins de les finestres de selecció. El PET amiloide (A06) és obligatori a S.",
        "blocking": {"resources": ["PET01", "PET_SALA"], "rules": ["R02-window-S"]},
        "affected": [p["id"] for p in participants],
        "suggestions": ["Habilitar franges extraordinàries de PET", "Valorar un altre equip PET autoritzat"],
    },
    "resolved": None,
}
day1 = [a for a in planned["P001"] if a["date"] == "2027-02-01"]  # A01, A03, A02 de P001
proposal_e10 = {
    "id": "PR-014", "created_at": "2027-01-31T18:21",
    "reason": {"type": "request", "id": "SOL-1", "text": "P001 demana canviar la cita de dilluns 1/2 (consentiment)"},
    "status": "pending", "feasible": True,
    "alternatives": [
        {"profile": "min_changes", "label": "Menys canvis", "recommended": True,
         "metrics": metrics(4, 1, 6),
         "diff": [move(day1[0], "2027-02-02", "08:00", "08:30"), move(day1[1], "2027-02-02", "08:40", "09:10"),
                  move(day1[2], "2027-02-02", "09:20", "10:05"), move(ap002, "2027-02-02", "10:30", "11:20")]},
        {"profile": "earliest", "label": "El més aviat possible", "recommended": False,
         "metrics": metrics(3, 1, 4),
         "diff": [move(day1[0], "2027-02-01", "12:00", "12:30"), move(day1[1], "2027-02-01", "12:40", "13:10"),
                  move(day1[2], "2027-02-01", "13:20", "14:05")]},
    ],
    "infeasibility": None, "resolved": None,
}
write("proposal_PR-012.json", proposal_e01)
write("proposal_PR-013.json", proposal_e06)
write("proposal_PR-014.json", proposal_e10)
write("proposals_pending.json", {"items": [summary(x) for x in (proposal_e01, proposal_e06, proposal_e10)]})

write("incident_E01_created.json", {"incident": incident(E01), "proposal": proposal_e01})
write("incident_E06_created.json", {"incident": incident(E06), "proposal": proposal_e06})

after = proposal_e01["alternatives"][0]["diff"][0]["after"]
notif_e01 = {"id": "NOT-2", "to": "P001", "channel": "sms", "at": "2027-02-01T12:10",
             "text": f"AssaigHub: la teva RM s'ha mogut al dimecres 3/2 a les {after['start']} (edifici B)."}
log_e01 = {"id": "LOG-3", "at": "2027-02-01T12:10", "actor": "coord", "role": "coord",
           "entity": {"type": "appointment", "id": "AP002"},
           "before": {"date": ap002["date"], "start": ap002["start"]}, "after": {"date": after["date"], "start": after["start"]},
           "reason": "E01 · Avaria RM01", "validation": "approved", "proposal_id": "PR-012"}
write("proposal_approved.json", {
    "proposal": {**proposal_e01, "status": "approved",
                 "resolved": {"at": "2027-02-01T12:10", "by": "coord", "profile": "min_days", "reason": None}},
    "notifications": [notif_e01], "changelog": [log_e01],
})
write("proposal_rejected.json", {**proposal_e10, "status": "rejected",
                                 "resolved": {"at": "2027-02-01T09:00", "by": "coord", "profile": None,
                                              "reason": "Ja s'ha parlat per telèfon amb el participant"}})

# ----------------------------------------------------------------------------- C1 · inici
write("alerts.json", {"items": [
    {"id": "AL-1", "type": "critical", "priority": 1, "title": "No hi ha agenda vàlida per al PET (E06)",
     "cause": "PET bloquejat de l'1/2 al 31/3", "resource_ids": ["PET01", "PET_SALA"],
     "participant_ids": [p["id"] for p in participants], "proposal_id": "PR-013",
     "created_at": "2027-02-01T08:05", "status": "open"},
    {"id": "AL-2", "type": "pending_validation", "priority": 2, "title": "Proposta per l'avaria de la RM (E01)",
     "cause": "RM01 fora de servei el 2/2 de 09:00 a 13:00", "resource_ids": ["RM01"], "participant_ids": ["P001"],
     "proposal_id": "PR-012", "created_at": "2027-02-01T12:05", "status": "open"},
    {"id": "AL-3", "type": "preventive", "priority": 3, "title": "Capacitat de PET justa al febrer",
     "cause": "La demanda de PET de selecció és propera a les franges lliures", "resource_ids": ["PET01"],
     "participant_ids": ["P007", "P008", "P009", "P010"], "proposal_id": None,
     "created_at": "2027-01-31T08:00", "status": "open"},
    {"id": "AL-4", "type": "operational", "priority": 4, "title": "Disponibilitat de març sense actualitzar (Neuropsicologia)",
     "cause": "La secció no ha publicat les franges de març (E08)", "resource_ids": ["NPS01", "NPS02"],
     "participant_ids": [], "proposal_id": None, "created_at": "2027-01-31T08:00", "status": "open"},
]})
week = sorted((a for items_ in planned.values() for a in items_ if WEEK[0] <= a["date"] <= WEEK[1]),
              key=lambda a: (a["date"], a["start"]))
write("appointments_week.json", {"from": WEEK[0], "to": WEEK[1], "items": week})

# ----------------------------------------------------------------------------- sol·licituds, historial, notificacions
write("requests.json", {"items": [sol1]})
write("request_created.json", {"id": "SOL-2", "participant_id": "P001", "type": "change", "appointment_id": "AP104",
                               "message": "Puc venir a la tarda?", "created_at": "2027-01-31T19:00",
                               "status": "pending", "proposal_id": "PR-016"})
write("changelog.json", {"items": sorted(changelog + [log_e01], key=lambda c: c["at"], reverse=True)})
write("notifications.json", {"items": [
    notif_e01,
    {"id": "NOT-1", "to": "P001", "channel": "sms", "at": "2027-01-31T10:00",
     "text": "AssaigHub: recordatori de la cita de dilluns 1/2 a les 09:00 (Consulta 1, edifici A)."},
]})
print("Fet.")
