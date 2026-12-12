"""Importador de AssaigHub: converteix els CSV de NEURO-RUTA 02 en tres JSON.

    python backend/importer/import_csv.py

Genera:
    data/generated/catalog.json        -> capa 1: recursos, calendaris, tancaments, trasllats
    protocols/neuro-ruta-02_v2.1.json  -> capa 2: visites, activitats, SoA, regles
    data/generated/participants.json   -> capa 3: participants i disponibilitat
    data/generated/operations.json     -> capa 4 inicial: cites i incidències

Només fa servir la biblioteca estàndard de Python.
"""
from __future__ import annotations

import csv
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CSV_DIR = ROOT / "data" / "csv"
OUT_DIR = ROOT / "data" / "generated"
PROTOCOL_DIR = ROOT / "protocols"

STUDY_ID = "NEURO-RUTA-02"
VERSION = "2.1"


def read(name: str) -> list[dict]:
    with open(CSV_DIR / name, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def write(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print(f"  {path.relative_to(ROOT)}")


# --------------------------------------------------------------------------- capa 1
GROUP_NAMES = {
    "NEU": "Neurologia", "NPS": "Neuropsicologia", "ENF": "Infermeria",
    "PET": "Equip PET", "RM": "Equip RM", "CONS": "Consultes",
    "SALA_NPS": "Sales de neuropsicologia", "BOX": "Boxes d'infermeria",
    "CADIRA": "Cadires d'infusió", "SALA_PET": "Sala PET", "SALA_RM": "Sala RM",
}
# Secció responsable de cada grup (qui pot editar-ne la disponibilitat)
GROUP_SECTION = {
    "NEU": "neurologia", "CONS": "neurologia",
    "NPS": "neuropsicologia", "SALA_NPS": "neuropsicologia",
    "ENF": "infermeria", "BOX": "infermeria", "CADIRA": "infermeria",
    "PET": "imatge", "SALA_PET": "imatge", "RM": "imatge", "SALA_RM": "imatge",
}


def build_catalog() -> dict:
    resources = []
    groups = {}
    for r in read("recursos.csv"):
        g = r["group_id"]
        groups[g] = {"id": g, "name": GROUP_NAMES.get(g, g), "section": GROUP_SECTION.get(g)}
        resources.append({
            "id": r["resource_id"],
            "group_id": g,
            "name": r["nom"],
            "building": r["edifici"],
            "capacity": int(r["capacitat"]),
            "usual_weekdays": [int(d) for d in r["dies_setmana_iso"].split(";")],
            "usual_start": r["inici_habitual"],
            "usual_end": r["fi_habitual"],
            "section": GROUP_SECTION.get(g),
        })

    slots = [
        {
            "resource_id": s["resource_id"],
            "date": s["data"],
            "start": s["inici"],
            "end": s["fi"],
            "status": s["status"],
            "reference": s["reference"] or None,
        }
        for s in read("calendaris_2027.csv")
    ]

    closures = [{"date": c["data"], "reason": c["motiu"]} for c in read("tancaments.csv")]

    return {
        "resource_groups": list(groups.values()),
        "resources": resources,
        "calendar_slots": slots,
        "closures": closures,
        # R07 / R08: valors globals del motor
        "post_buffer_min": 10,
        "building_transfer_min": {"A-A": 5, "B-B": 5, "A-B": 15, "B-A": 15},
        "timezone": "Europe/Madrid",
        "planning_start": "2027-01-31T00:00",
    }


# --------------------------------------------------------------------------- capa 2
# Propietats de cada activitat que no són als CSV de forma estructurada (vénen del protocol PDF)
REST_AFTER = {"A04": 15}
RESULT_DELAY = {  # informe simulat disponible a les 08:00 del dia natural +N
    "A03": {"days": 2, "at": "08:00"},
    "A05": {"days": 1, "at": "08:00"},
    "A06": {"days": 1, "at": "08:00"},
}


def build_protocol() -> dict:
    visits = []
    for i, v in enumerate(read("visites.csv"), start=1):
        visits.append({
            "id": v["visit_id"],
            "name": v["nom"],
            "order": i,
            "window": [int(v["dia_min"]), int(v["dia_max"])],
            "anchor": v["ancora"],
        })
    visit_ids = [v["id"] for v in visits]

    activities = []
    for a in read("activitats.csv"):
        activities.append({
            "id": a["activity_id"],
            "name": a["nom"],
            "duration_min": int(a["durada_min"]),
            "resource_groups": a["grups_simultanis"].split(";"),
            "service": a["servei"],
            "rest_after_min": REST_AFTER.get(a["activity_id"], 0),
            "result_delay": RESULT_DELAY.get(a["activity_id"]),
            "note": a["nota"],
        })

    soa = []
    for row in read("schedule_of_activities.csv"):
        act = row["activity_id"]
        for vid in visit_ids:
            mode = row[vid].strip()
            if mode == "-":
                continue
            entry = {"visit": vid, "activity": act, "mode": mode}
            if mode == "O" and act == "A07":
                entry["condition"] = "accepta_tau && elegible_tau"
            soa.append(entry)

    def visits_with(act: str) -> list[str]:
        return [e["visit"] for e in soa if e["activity"] == act]

    admin_visits = visits_with("A09")  # B W4 W8 W12 W16 W20

    # Regles del protocol amb el vocabulari de 6 tipus (secció "Vocabulari de regles" de l'especificació).
    # Les regles globals (R07, R08, R09, R10, R11, R12) les aplica el motor i no són aquí.
    rules = [
        {"id": "R02-anchor", "source": "R02", "type": "anchor", "visit": "B", "activity": "A09",
         "text": "A09 de la visita B defineix el dia 0 (D0), dins del rang del participant"},
        *[
            {"id": f"R02-window-{v['id']}", "source": "R02", "type": "window", "visit": v["id"],
             "min": v["window"][0], "max": v["window"][1], "anchor": "D0",
             "text": f"{v['id']} entre D0{v['window'][0]:+d} i D0{v['window'][1]:+d}"}
            for v in visits
        ],
        {"id": "R01", "source": "R01", "type": "order", "before": "A01", "after": "*",
         "scope": "same_visit", "visits": ["S"],
         "text": "A01 (consentiment) abans de qualsevol altra activitat"},
        {"id": "R03-a03-a02", "source": "R03", "type": "order", "before": "A03", "after": "A02",
         "scope": "same_visit", "visits": "*", "text": "A03 abans d'A02 a cada visita"},
        {"id": "R03-a02-a08", "source": "R03", "type": "order", "before": "A02", "after": "A08",
         "scope": "same_visit", "visits": "*", "text": "A08 després d'A02"},
        {"id": "R05-a03-a08", "source": "R05", "type": "order", "before": "A03", "after": "A08",
         "scope": "same_visit", "visits": admin_visits, "text": "A08 després d'A03"},
        {"id": "R05-a08-a09", "source": "R05", "type": "order", "before": "A08", "after": "A09",
         "scope": "same_visit", "visits": admin_visits, "text": "A09 després d'A08"},
        {"id": "R03-a10-last", "source": "R03", "type": "order", "before": "*", "after": "A10",
         "scope": "same_visit", "visits": "*", "text": "A10 és l'última activitat de la visita"},
        {"id": "R04-results", "source": "R04", "type": "needs_result", "activity": "A08",
         "requires": ["A03", "A05", "A06"], "visits": ["S"],
         "text": "A S, A08 només amb els informes d'A03, A05 i A06"},
        {"id": "R05-rm-results", "source": "R05", "type": "needs_result", "activity": "A08",
         "requires": ["A05"], "visits": ["W8", "W16"],
         "text": "A W8 i W16, A08 només amb l'informe de la RM"},
        {"id": "R06-days", "source": "R06", "type": "day_relation", "a": "A06", "b": "A07",
         "relation": "different_day", "text": "PET amiloide i PET tau en dies diferents"},
        {"id": "R06-condition", "source": "R06", "type": "condition", "activity": "A07",
         "expression": "accepta_tau && elegible_tau",
         "text": "A07 només si el participant accepta i és elegible"},
    ]

    return {
        "study_id": STUDY_ID,
        "name": "NEURO-RUTA 02",
        "sponsor": "Promotor fictici",
        "version": VERSION,
        "status": "published",
        "anchor": {"name": "D0", "defined_by": {"visit": "B", "activity": "A09"}},
        "participant_attributes": [
            {"key": "accepta_tau", "type": "boolean", "label": "Accepta PET tau"},
            {"key": "elegible_tau", "type": "boolean", "label": "Elegible per a PET tau"},
        ],
        "visits": visits,
        "activities": activities,
        "soa": soa,
        "rules": rules,
        "preferences": ["earliest", "min_days", "min_changes"],
    }


# --------------------------------------------------------------------------- capa 3
STATE_MAP = {"SCREENING_PENDING": "en_seleccio"}


def build_participants() -> dict:
    avail = defaultdict(list)
    for a in read("disponibilitat_participants.csv"):
        avail[a["participant_id"]].append(
            {"weekday": int(a["dia_setmana_iso"]), "start": a["inici"], "end": a["fi"]}
        )
    participants = []
    for p in read("participants.csv"):
        participants.append({
            "id": p["participant_id"],
            "study_id": p["study_id"],
            "d0_preferred": p["d0_preferit"],
            "d0_min": p["d0_min"],
            "d0_max": p["d0_max"],
            "attributes": {
                "accepta_tau": p["accepta_tau"] == "YES",
                "elegible_tau": p["elegible_tau"] == "YES",
            },
            "max_active_min_day": int(p["max_min_actius_dia"]),
            "needs_companion_nps": p["acompanyant_nps"] == "YES",
            "status": STATE_MAP.get(p["estat"], p["estat"]),
            "preference": p["preferencia"],
            "availability": avail[p["participant_id"]],
        })
    return {"participants": participants}


# --------------------------------------------------------------------------- capa 4
def build_operations() -> dict:
    appointments = [
        {
            "id": c["appointment_id"],
            "participant_id": c["participant_id"],
            "visit_id": c["visit_id"],
            "activity_id": c["activity_id"],
            "date": c["data"],
            "start": c["inici"],
            "end": c["fi"],
            "resource_ids": c["resource_ids"].split(";"),
            "status": "confirmed" if c["status"] == "CONFIRMED" else c["status"].lower(),
            "provisional": False,
        }
        for c in read("cites_inicials.csv")
    ]
    incidents = [
        {
            "id": i["scenario_id"],
            "trigger_at": i["trigger_at"],
            "type": i["type"],
            "target_id": i["target_id"],
            "period": i["data_o_periode"] or None,
            "start": i["inici"] or None,
            "end": i["fi"] or None,
            "reference": i["reference"] or None,
            "description": i["accio"],
            "status": "open",
        }
        for i in read("incidencies.csv")
    ]
    clinical_demo = read("registre_clinic_demo.csv")
    return {"appointments": appointments, "incidents": incidents,
            "clinical_demo": clinical_demo, "changelog": []}


def main() -> None:
    print("Generant JSON a partir dels CSV...")
    write(OUT_DIR / "catalog.json", build_catalog())
    write(PROTOCOL_DIR / "neuro-ruta-02_v2.1.json", build_protocol())
    write(OUT_DIR / "participants.json", build_participants())
    write(OUT_DIR / "operations.json", build_operations())
    print("Fet.")


if __name__ == "__main__":
    main()
