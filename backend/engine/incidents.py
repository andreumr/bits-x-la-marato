"""Aplica una incidència, un canvi de franges o una sol·licitud sobre una CÒPIA de l'estat.

El solver replanifica sobre l'estat resultant. Res d'això toca la base de dades.
Extensions de l'estat que entén el motor (i, quan cal, el validador):
    state["participant_blocks"] = [{"participant_id", "date", "start", "end"}]   el participant no pot venir
    state["result_delay_extra"] = [{"participant_id", "activity_id", "visit_id", "days"}]   informe que arriba més tard
                                  (visit_id opcional: sense, s'aplica a totes les visites)
"""
from __future__ import annotations

import re
from datetime import date, timedelta

WEEKDAYS_CA = {"dilluns": 1, "dimarts": 2, "dimecres": 3, "dijous": 4, "divendres": 5, "dissabte": 6, "diumenge": 7}


def _m(hhmm: str) -> int:
    return int(hhmm[:2]) * 60 + int(hhmm[3:5])


def _hhmm(m: int) -> str:
    return f"{m // 60:02d}:{m % 60:02d}"


def _days(date_from: str, date_to: str | None):
    d, end = date.fromisoformat(date_from), date.fromisoformat(date_to or date_from)
    while d <= end:
        yield d.isoformat()
        d += timedelta(days=1)


def block_resources(state: dict, resource_ids: set[str], date_from: str, date_to: str | None,
                    start: str | None, end: str | None) -> None:
    """Treu de les franges FREE el període indicat (cada dia, de start a end; tot el dia si no n'hi ha)."""
    days = set(_days(date_from, date_to))
    b0, b1 = (_m(start), _m(end)) if start and end else (0, 24 * 60)
    out = []
    for s in state["catalog"]["calendar_slots"]:
        if s["resource_id"] not in resource_ids or s["date"] not in days or s["status"] != "FREE":
            out.append(s)
            continue
        s0, s1 = _m(s["start"]), _m(s["end"])
        if s1 <= b0 or s0 >= b1:
            out.append(s)
            continue
        if s0 < b0:
            out.append({**s, "end": _hhmm(b0)})
        out.append({**s, "start": _hhmm(max(s0, b0)), "end": _hhmm(min(s1, b1)), "status": "BUSY",
                    "reference": "INCIDENCIA"})
        if s1 > b1:
            out.append({**s, "start": _hhmm(b1)})
    state["catalog"]["calendar_slots"] = out


def block_participant(state: dict, participant_id: str, day: str, start: str = "00:00", end: str = "23:55") -> None:
    state.setdefault("participant_blocks", []).append(
        {"participant_id": participant_id, "date": day, "start": start, "end": end})


def parse_availability(text: str) -> list[dict]:
    """'Substituir disponibilitat per dimarts i divendres 08:00-12:00' -> [{weekday 2…}, {weekday 5…}]."""
    times = re.findall(r"(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})", text)
    days = [n for w, n in WEEKDAYS_CA.items() if re.search(rf"\b{w}\b", text.lower())]
    if not times or not days:
        raise ValueError(f"No s'entén la disponibilitat: {text}")
    return [{"weekday": d, "start": s, "end": e} for d in days for s, e in times]


def apply_incident(state: dict, incident: dict) -> None:
    t = incident["type"]
    if t in ("BLOCK_RESOURCE", "BLOCK_GROUP"):
        if t == "BLOCK_GROUP":
            ids = {r["id"] for r in state["catalog"]["resources"] if r["group_id"] == incident["target_id"]}
        else:
            ids = {incident["target_id"]}
        block_resources(state, ids, incident["date_from"], incident.get("date_to"), incident.get("start"),
                        incident.get("end"))
    elif t == "CANCEL_APPOINTMENT":
        a = next(x for x in state["appointments"] if x["id"] == incident["reference"])
        block_participant(state, a["participant_id"], a["date"], a["start"], a["end"])
    elif t == "RESULT_DELAY":
        m = re.search(r"(\d+)\s*dies", incident.get("description") or "")
        days = incident.get("days") or (int(m.group(1)) if m else 1)
        visit = incident.get("visit_id")
        if not visit:  # per defecte, la primera visita on el participant té aquesta activitat
            mine = sorted((a for a in state["appointments"] if a["participant_id"] == incident["target_id"]
                           and a["activity_id"] == incident["reference"] and a["status"] != "cancelled"),
                          key=lambda a: (a["date"], a["start"]))
            visit = mine[0]["visit_id"] if mine else None
        state.setdefault("result_delay_extra", []).append(
            {"participant_id": incident["target_id"], "activity_id": incident["reference"], "visit_id": visit,
             "days": days})
    elif t == "LIMIT_AVAILABILITY":
        avail = incident.get("availability") or parse_availability(incident.get("description") or "")
        for p in state["participants"]:
            if p["id"] == incident["target_id"]:
                p["availability"] = avail
    else:
        raise ValueError(f"Tipus d'incidència desconegut: {t}")


def apply_slot_change(state: dict, change: dict) -> None:
    slots = state["catalog"]["calendar_slots"]
    state["catalog"]["calendar_slots"] = [
        s for s in slots if not (s["resource_id"] == change["resource_id"] and s["date"] == change["date"])
    ] + [{"resource_id": change["resource_id"], "date": change["date"], "reference": None, **s}
         for s in change["slots"]]


def apply_request(state: dict, request_appointment_id: str) -> None:
    """Canviar o anul·lar una cita: el participant no pot venir aquell dia."""
    a = next(x for x in state["appointments"] if x["id"] == request_appointment_id)
    block_participant(state, a["participant_id"], a["date"])
