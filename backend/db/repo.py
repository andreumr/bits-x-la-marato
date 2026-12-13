"""Accés a dades. Les funciones de lectura retornen les formes de docs/contracte-api.md.

Aquí no hi ha lògica de negoci (validar propostes, generar alertes…): això va a la capa d'API.
Per escriure diverses coses alhora, embolcalleu les crides amb connection.transaction(conn).
"""
from __future__ import annotations

import sqlite3
from datetime import date, timedelta

from .connection import dumps, loads

ACTIVE = ("proposed", "confirmed", "done")  # estats de cita que ocupen recursos


# ============================================================================ utilitats
def _min(hhmm: str) -> int:
    h, m = hhmm.split(":")
    return int(h) * 60 + int(m)


def _hhmm(minutes: int) -> str:
    return f"{minutes // 60:02d}:{minutes % 60:02d}"


def _rows(conn, sql: str, params=()) -> list[sqlite3.Row]:
    return conn.execute(sql, params).fetchall()


# ============================================================================ settings i IDs
def settings(conn) -> dict:
    return {r["key"]: loads(r["value"]) for r in _rows(conn, "SELECT key, value FROM settings")}


def get_setting(conn, key: str):
    row = conn.execute("SELECT value FROM settings WHERE key = ?", (key,)).fetchone()
    return loads(row["value"]) if row else None


def set_setting(conn, key: str, value) -> None:
    conn.execute("INSERT INTO settings VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                 (key, dumps(value)))


def today(conn) -> str:
    return get_setting(conn, "today")


def next_id(conn, prefix: str) -> str:
    """Següent ID d'un objecte creat pel sistema: PR-001, AL-001, SOL-001, LOG-001, NOT-001, INC-001."""
    n = get_setting(conn, f"seq:{prefix}") or 1
    set_setting(conn, f"seq:{prefix}", n + 1)
    return f"{prefix}-{n:03d}"


def next_appointment_id(conn) -> str:
    """AP003, AP004… (continua la numeració dels CSV)."""
    nums = [int(r["id"][2:]) for r in _rows(conn, "SELECT id FROM appointments WHERE id GLOB 'AP[0-9]*'")]
    return f"AP{max(nums, default=0) + 1:03d}"


# ============================================================================ capa 1 · catàleg
def _resource(r: sqlite3.Row) -> dict:
    return {"id": r["id"], "group_id": r["group_id"], "name": r["name"], "building": r["building"],
            "capacity": r["capacity"], "usual_weekdays": loads(r["usual_weekdays_json"]),
            "usual_start": r["usual_start"], "usual_end": r["usual_end"], "section": r["section"]}


def resources(conn, section: str | None = None) -> list[dict]:
    sql, params = "SELECT * FROM resources", ()
    if section:
        sql, params = sql + " WHERE section = ?", (section,)
    return [_resource(r) for r in _rows(conn, sql + " ORDER BY id", params)]


def resource_map(conn) -> dict[str, dict]:
    return {r["id"]: r for r in resources(conn)}


def resource_groups(conn, with_resources: bool = True) -> list[dict]:
    groups = [dict(r) for r in _rows(conn, "SELECT id, name, section FROM resource_groups ORDER BY id")]
    if with_resources:
        by_group: dict[str, list[str]] = {}
        for r in _rows(conn, "SELECT id, group_id FROM resources ORDER BY id"):
            by_group.setdefault(r["group_id"], []).append(r["id"])
        for g in groups:
            g["resources"] = by_group.get(g["id"], [])
    return groups


def calendar_loaded_until(conn) -> dict[str, str]:
    """Última data amb alguna franja carregada (lliure o ocupada), per recurs."""
    return {r["resource_id"]: r["last"] for r in
            _rows(conn, "SELECT resource_id, MAX(date) AS last FROM calendar_slots GROUP BY resource_id", [])}


def calendar_slots(conn, date_from: str | None = None, date_to: str | None = None,
                   resource_ids: list[str] | None = None) -> list[dict]:
    """Disponibilitat (FREE / BUSY), sense reserves."""
    sql, params = "SELECT resource_id, date, start, end, status, reference FROM calendar_slots WHERE 1=1", []
    if date_from:
        sql += " AND date >= ?"; params.append(date_from)
    if date_to:
        sql += " AND date <= ?"; params.append(date_to)
    if resource_ids is not None:
        sql += f" AND resource_id IN ({','.join('?' * len(resource_ids))})"; params += resource_ids
    return [dict(r) for r in _rows(conn, sql + " ORDER BY resource_id, date, start", params)]


def replace_slots(conn, resource_id: str, day: str, slots: list[dict]) -> None:
    """Substitueix la disponibilitat d'un recurs en un dia (PUT /resources/{id}/slots)."""
    conn.execute("DELETE FROM calendar_slots WHERE resource_id = ? AND date = ?", (resource_id, day))
    conn.executemany(
        "INSERT INTO calendar_slots (resource_id, date, start, end, status, reference) VALUES (?, ?, ?, ?, ?, ?)",
        [(resource_id, day, s["start"], s["end"], s["status"], s.get("reference")) for s in slots],
    )


def closures(conn) -> list[dict]:
    return [dict(r) for r in _rows(conn, "SELECT date, reason FROM closures ORDER BY date")]


def calendar(conn, date_from: str, date_to: str, group: str | None = None,
             section: str | None = None) -> dict:
    """GET /resources/calendar: disponibilitat + reserves derivades de les cites (amb el marge posterior)."""
    buffer = get_setting(conn, "post_buffer_min")
    res = [r for r in resources(conn, section) if group is None or r["group_id"] == group]
    ids = [r["id"] for r in res]
    base = calendar_slots(conn, date_from, date_to, ids)
    appts = [a for a in list_appointments(conn, date_from, date_to, enrich=False) if not a["provisional"]]

    out = []
    for r in res:
        slots_by_day: dict[str, list[dict]] = {}
        for s in base:
            if s["resource_id"] == r["id"]:
                slots_by_day.setdefault(s["date"], []).append(s)
        busy_by_day: dict[str, list[tuple[int, int, dict]]] = {}
        for a in appts:
            if r["id"] in a["resource_ids"]:
                busy_by_day.setdefault(a["date"], []).append((_min(a["start"]), _min(a["end"]) + buffer, a))

        slots, occupancy = [], []
        for day in sorted(set(slots_by_day) | set(busy_by_day)):
            reserved = sorted(busy_by_day.get(day, []), key=lambda x: x[0])
            total = used = 0
            for s in slots_by_day.get(day, []):
                s0, s1 = _min(s["start"]), _min(s["end"])
                total += s1 - s0
                if s["status"] == "BUSY":
                    used += s1 - s0
                    slots.append({"date": day, "start": s["start"], "end": s["end"], "status": "BUSY",
                                  "appointment_id": None, "participant_id": None, "reference": s.get("reference")})
                    continue
                cursor = s0  # FREE menys les reserves
                for b0, b1, _ in reserved:
                    if b1 <= cursor or b0 >= s1:
                        continue
                    if b0 > cursor:
                        slots.append({"date": day, "start": _hhmm(cursor), "end": _hhmm(b0), "status": "FREE",
                                      "appointment_id": None, "participant_id": None})
                    used += min(b1, s1) - max(b0, cursor)
                    cursor = max(cursor, b1)
                if cursor < s1:
                    slots.append({"date": day, "start": _hhmm(cursor), "end": s["end"], "status": "FREE",
                                  "appointment_id": None, "participant_id": None})
            for b0, b1, a in reserved:
                slots.append({"date": day, "start": _hhmm(b0), "end": _hhmm(b1), "status": "RESERVED",
                              "appointment_id": a["id"], "participant_id": a["participant_id"]})
            occupancy.append({"date": day, "pct": round(100 * used / total) if total else 0})
        slots.sort(key=lambda x: (x["date"], x["start"]))
        out.append({"id": r["id"], "name": r["name"], "group_id": r["group_id"], "building": r["building"],
                    "slots": slots, "occupancy": occupancy})
    return {"from": date_from, "to": date_to, "resources": out}


# ============================================================================ capa 2 · estudis i protocol
def study_ids(conn) -> list[str]:
    return [r["id"] for r in _rows(conn, "SELECT id FROM studies ORDER BY id")]


def get_protocol(conn, study_id: str, version: str | None = None) -> dict | None:
    """Per defecte, l'última versió publicada. version='draft' per a l'esborrany."""
    if version:
        row = conn.execute("SELECT body_json FROM protocol_versions WHERE study_id = ? AND version = ?",
                           (study_id, version)).fetchone()
    else:
        row = conn.execute("SELECT body_json FROM protocol_versions WHERE study_id = ? AND status = 'published' "
                           "ORDER BY published_at DESC, version DESC LIMIT 1", (study_id,)).fetchone()
    return loads(row["body_json"]) if row else None


def save_draft(conn, study_id: str, protocol: dict) -> dict:
    now = today(conn) + "T00:00"
    body = {**protocol, "study_id": study_id, "version": "draft", "status": "draft"}
    conn.execute("INSERT INTO protocol_versions VALUES (?, 'draft', 'draft', ?, NULL, ?) "
                 "ON CONFLICT(study_id, version) DO UPDATE SET body_json = excluded.body_json, "
                 "created_at = excluded.created_at", (study_id, now, dumps(body)))
    return {"version": "draft", "saved_at": now}


def publish_protocol(conn, study_id: str, version: str, protocol: dict) -> dict:
    """Desa una versió publicada i esborra l'esborrany. Les comprovacions les fa qui crida."""
    now = today(conn) + "T00:00"
    body = {**protocol, "study_id": study_id, "version": version, "status": "published"}
    conn.execute("INSERT INTO protocol_versions VALUES (?, ?, 'published', ?, ?, ?)",
                 (study_id, version, now, now, dumps(body)))
    conn.execute("DELETE FROM protocol_versions WHERE study_id = ? AND version = 'draft'", (study_id,))
    conn.execute("UPDATE studies SET status = 'active' WHERE id = ?", (study_id,))
    return {"version": version, "published_at": now}


def create_study(conn, study_id: str, name: str, sponsor: str | None) -> dict:
    conn.execute("INSERT INTO studies VALUES (?, ?, ?, 'draft')", (study_id, name, sponsor))
    save_draft(conn, study_id, {
        "study_id": study_id, "name": name, "sponsor": sponsor, "anchor": None,
        "participant_attributes": [], "visits": [], "activities": [], "soa": [], "rules": [],
        "preferences": ["earliest", "min_days", "min_changes"],
    })
    return get_study(conn, study_id)


def get_study(conn, study_id: str) -> dict | None:
    row = conn.execute("SELECT * FROM studies WHERE id = ?", (study_id,)).fetchone()
    if not row:
        return None
    t = today(conn)
    protocol = get_protocol(conn, study_id)
    by_status = {r["status"]: r["n"] for r in _rows(
        conn, "SELECT status, COUNT(*) n FROM participants WHERE study_id = ? GROUP BY status", (study_id,))}
    nxt = conn.execute(
        "SELECT MIN(a.date) d FROM appointments a JOIN participants p ON p.id = a.participant_id "
        f"WHERE p.study_id = ? AND a.date >= ? AND a.status IN {ACTIVE}", (study_id, t)).fetchone()["d"]
    pids = set(participant_ids(conn, study_id))
    open_alerts = sum(1 for a in list_alerts(conn, "open") if not a.get("participant_ids")
                      or pids & set(a["participant_ids"]))
    return {"id": row["id"], "name": row["name"], "sponsor": row["sponsor"],
            "protocol_version": protocol["version"] if protocol else None, "status": row["status"],
            "participants_total": sum(by_status.values()), "participants_by_status": by_status,
            "next_visit": nxt, "open_alerts": open_alerts}


def list_studies(conn) -> list[dict]:
    return [get_study(conn, sid) for sid in study_ids(conn)]


# ============================================================================ capa 3 · participants
def participant_ids(conn, study_id: str | None = None) -> list[str]:
    if study_id:
        return [r["id"] for r in _rows(conn, "SELECT id FROM participants WHERE study_id = ? ORDER BY id", (study_id,))]
    return [r["id"] for r in _rows(conn, "SELECT id FROM participants ORDER BY id")]


def participant_code(participant_id: str, study_id: str) -> str:
    """Codi del participant dins del seu estudi (P001…). L'id global és «ESTUDI-codi»; els 10 participants
    originals de NEURO-RUTA-02 (dades de l'organització) conserven el codi pelat com a id."""
    prefix = f"{study_id}-"
    return participant_id[len(prefix):] if participant_id.startswith(prefix) else participant_id


def new_participant_id(conn, study_id: str, code: str) -> str:
    """Id global d'un participant nou: sempre «ESTUDI-codi»."""
    return f"{study_id}-{code}"


def participant_records(conn, study_id: str | None = None) -> list[dict]:
    """Participants amb la forma de data/generated/participants.json (+ d0 i contact)."""
    sql, params = "SELECT * FROM participants", ()
    if study_id:
        sql, params = sql + " WHERE study_id = ?", (study_id,)
    avail: dict[str, list[dict]] = {}
    for r in _rows(conn, "SELECT * FROM participant_availability ORDER BY participant_id, weekday, start"):
        avail.setdefault(r["participant_id"], []).append({"weekday": r["weekday"], "start": r["start"], "end": r["end"]})
    return [{
        "id": r["id"], "code": participant_code(r["id"], r["study_id"]), "study_id": r["study_id"],
        "d0_preferred": r["d0_preferred"], "d0_min": r["d0_min"],
        "d0_max": r["d0_max"], "d0": r["d0"], "attributes": loads(r["attributes_json"]),
        "max_active_min_day": r["max_active_min_day"], "needs_companion_nps": bool(r["needs_companion_nps"]),
        "status": r["status"], "preference": r["preference"], "contact": loads(r["contact_json"]),
        "availability": avail.get(r["id"], []),
    } for r in _rows(conn, sql + " ORDER BY id", params)]


def get_participant_record(conn, participant_id: str) -> dict | None:
    return next((p for p in participant_records(conn) if p["id"] == participant_id), None)


def insert_participant(conn, p: dict) -> None:
    conn.execute(
        "INSERT INTO participants VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (p["id"], p["study_id"], p.get("status", "screening"), p.get("d0_preferred"), p.get("d0_min"),
         p.get("d0_max"), p.get("d0"), p.get("max_active_min_day"), int(bool(p.get("needs_companion_nps"))),
         dumps(p.get("attributes", {})), p.get("preference"), dumps(p.get("contact")) if p.get("contact") else None),
    )
    conn.executemany("INSERT INTO participant_availability VALUES (?, ?, ?, ?)",
                     [(p["id"], a["weekday"], a["start"], a["end"]) for a in p.get("availability", [])])


def update_participant(conn, participant_id: str, **fields) -> None:
    """Camps permesos: status, d0."""
    for key in fields:
        if key not in ("status", "d0"):
            raise ValueError(f"camp no editable: {key}")
    if fields:
        sets = ", ".join(f"{k} = ?" for k in fields)
        conn.execute(f"UPDATE participants SET {sets} WHERE id = ?", (*fields.values(), participant_id))


def replace_availability(conn, participant_id: str, availability: list[dict]) -> None:
    conn.execute("DELETE FROM participant_availability WHERE participant_id = ?", (participant_id,))
    conn.executemany("INSERT INTO participant_availability VALUES (?, ?, ?, ?)",
                     [(participant_id, a["weekday"], a["start"], a["end"]) for a in availability])


def _days_in_hospital(appts: list[dict]) -> int:
    return len({a["date"] for a in appts if a["status"] in ACTIVE and not a["provisional"]})


def list_participants(conn, study_id: str) -> list[dict]:
    """GET /studies/{id}/participants (resum per a C4)."""
    t = today(conn)
    protocol = get_protocol(conn, study_id)
    first_visit = protocol["visits"][0]["id"] if protocol and protocol["visits"] else None
    open_alerts = list_alerts(conn, "open")
    out = []
    for p in participant_records(conn, study_id):
        appts = list_appointments(conn, participant_id=p["id"])
        upcoming = [a for a in appts if a["date"] >= t and a["status"] in ACTIVE]
        nxt = upcoming[0] if upcoming else None
        current = nxt["visit_id"] if nxt else (appts[-1]["visit_id"] if appts else first_visit)
        out.append({
            "id": p["id"], "code": p["code"], "status": p["status"], "d0_preferred": p["d0_preferred"],
            "d0_range": [p["d0_min"], p["d0_max"]], "d0": p["d0"], "current_visit": current,
            "next_appointment": nxt,
            "alerts": sum(1 for a in open_alerts if p["id"] in a.get("participant_ids", [])),
            "days_in_hospital": _days_in_hospital(appts),
        })
    return out


def get_participant(conn, participant_id: str, include_history: bool = True) -> dict | None:
    """GET /participants/{id}: fitxa i ruta (C5, P1)."""
    p = get_participant_record(conn, participant_id)
    if not p:
        return None
    t = today(conn)
    protocol = get_protocol(conn, p["study_id"]) or {"visits": [], "activities": []}
    appts = [a for a in list_appointments(conn, participant_id=participant_id) if a["status"] != "cancelled"]
    d0 = p["d0"] or p["d0_preferred"]

    windows = []
    for v in protocol["visits"]:
        mine = [a for a in appts if a["visit_id"] == v["id"]]
        if mine and all(a["status"] == "done" for a in mine):
            status = "completed"
        elif any(not a["provisional"] for a in mine):
            status = "scheduled"
        else:
            status = "pending"
        lo, hi = v["window"]
        windows.append({"visit_id": v["id"], "name": v.get("name", v["id"]),
                        "from": (date.fromisoformat(d0) + timedelta(days=lo)).isoformat() if d0 else None,
                        "to": (date.fromisoformat(d0) + timedelta(days=hi)).isoformat() if d0 else None,
                        "status": status})

    delays = {a["id"]: a.get("result_delay") for a in protocol["activities"]}
    pending = []
    for a in appts:
        delay = delays.get(a["activity_id"])
        if delay and not a["provisional"]:
            at = f"{(date.fromisoformat(a['date']) + timedelta(days=delay['days'])).isoformat()}T{delay['at']}"
            if at > f"{t}T00:00":
                pending.append({"activity_id": a["activity_id"], "appointment_id": a["id"], "available_at": at})

    route = {"participant": p, "d0": p["d0"], "windows": windows, "appointments": appts,
             "pending_results": pending, "requests": list_requests(conn, participant_id=participant_id)}
    if include_history:
        route["history"] = list_changelog(conn, participant_id=participant_id)
    return route


# ============================================================================ capa 4 · cites
def _appointment(r: sqlite3.Row) -> dict:
    return {"id": r["id"], "participant_id": r["participant_id"], "visit_id": r["visit_id"],
            "activity_id": r["activity_id"], "date": r["date"], "start": r["start"], "end": r["end"],
            "resource_ids": loads(r["resource_ids_json"]), "status": r["status"],
            "provisional": bool(r["provisional"]), "proposal_id": r["proposal_id"]}


def _enricher(conn):
    """Afegeix activity_name i location (contracte, objecte Appointment)."""
    res = resource_map(conn)
    study_of = {r["id"]: r["study_id"] for r in _rows(conn, "SELECT id, study_id FROM participants")}
    names: dict[str, dict[str, str]] = {}

    def enrich(a: dict) -> dict:
        sid = study_of.get(a["participant_id"])
        if sid not in names:
            proto = get_protocol(conn, sid) or {"activities": []}
            names[sid] = {x["id"]: x["name"] for x in proto["activities"]}
        room = res.get(a["resource_ids"][-1]) if a["resource_ids"] else None
        return {**a, "activity_name": names[sid].get(a["activity_id"], a["activity_id"]),
                "location": {"building": room["building"], "room": room["name"]} if room else None}
    return enrich


def list_appointments(conn, date_from: str | None = None, date_to: str | None = None,
                      participant_id: str | None = None, study_id: str | None = None,
                      include_cancelled: bool = False, enrich: bool = True) -> list[dict]:
    sql, params = "SELECT a.* FROM appointments a JOIN participants p ON p.id = a.participant_id WHERE 1=1", []
    if date_from:
        sql += " AND a.date >= ?"; params.append(date_from)
    if date_to:
        sql += " AND a.date <= ?"; params.append(date_to)
    if participant_id:
        sql += " AND a.participant_id = ?"; params.append(participant_id)
    if study_id:
        sql += " AND p.study_id = ?"; params.append(study_id)
    if not include_cancelled:
        sql += " AND a.status != 'cancelled'"
    items = [_appointment(r) for r in _rows(conn, sql + " ORDER BY a.date, a.start, a.id", params)]
    if enrich:
        e = _enricher(conn)
        items = [e(a) for a in items]
    return items


def get_appointment(conn, appointment_id: str, enrich: bool = True) -> dict | None:
    r = conn.execute("SELECT * FROM appointments WHERE id = ?", (appointment_id,)).fetchone()
    if not r:
        return None
    a = _appointment(r)
    return _enricher(conn)(a) if enrich else a


def insert_appointment(conn, a: dict) -> str:
    aid = a.get("id") or next_appointment_id(conn)
    conn.execute("INSERT INTO appointments VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                 (aid, a["participant_id"], a["visit_id"], a["activity_id"], a["date"], a["start"], a["end"],
                  dumps(a["resource_ids"]), a.get("status", "proposed"), int(bool(a.get("provisional"))),
                  a.get("proposal_id")))
    return aid


def update_appointment(conn, appointment_id: str, **fields) -> None:
    """Camps permesos: date, start, end, resource_ids, status, provisional, proposal_id."""
    cols = {"date": "date", "start": "start", "end": "end", "resource_ids": "resource_ids_json",
            "status": "status", "provisional": "provisional", "proposal_id": "proposal_id"}
    values = []
    for k, v in fields.items():
        if k not in cols:
            raise ValueError(f"camp no editable: {k}")
        values.append(dumps(v) if k == "resource_ids" else int(v) if k == "provisional" else v)
    if fields:
        sets = ", ".join(f"{cols[k]} = ?" for k in fields)
        conn.execute(f"UPDATE appointments SET {sets} WHERE id = ?", (*values, appointment_id))


# ============================================================================ capa 4 · documents
# Propostes, incidències, sol·licituds, alertes, historial i notificacions: columnes per filtrar + body_json.
def _get_doc(conn, table: str, doc_id: str) -> dict | None:
    row = conn.execute(f"SELECT body_json FROM {table} WHERE id = ?", (doc_id,)).fetchone()
    return loads(row["body_json"]) if row else None


def _list_docs(conn, table: str, where: str = "1=1", params=(), order: str = "id") -> list[dict]:
    return [loads(r["body_json"]) for r in _rows(conn, f"SELECT body_json FROM {table} WHERE {where} ORDER BY {order}", params)]


# --- propostes
def insert_proposal(conn, p: dict) -> dict:
    p = {**p, "id": p.get("id") or next_id(conn, "PR")}
    conn.execute("INSERT INTO proposals VALUES (?, ?, ?, ?)", (p["id"], p["status"], p["created_at"], dumps(p)))
    return p


def update_proposal(conn, p: dict) -> None:
    conn.execute("UPDATE proposals SET status = ?, body_json = ? WHERE id = ?", (p["status"], dumps(p), p["id"]))


def get_proposal(conn, proposal_id: str) -> dict | None:
    return _get_doc(conn, "proposals", proposal_id)


def list_proposals(conn, status: str | None = None, summary: bool = True) -> list[dict]:
    """Amb summary=True, sense diff ni per_participant (GET /proposals)."""
    where, params = ("status = ?", (status,)) if status else ("1=1", ())
    items = _list_docs(conn, "proposals", where, params, order="created_at DESC, id DESC")
    if summary:
        items = [{**p, "alternatives": [
            {**{k: v for k, v in alt.items() if k != "diff"},
             "metrics": {k: v for k, v in alt.get("metrics", {}).items() if k != "per_participant"}}
            for alt in p.get("alternatives", [])]} for p in items]
    return items


# --- incidències
def insert_incident(conn, i: dict) -> dict:
    i = {**i, "id": i.get("id") or next_id(conn, "INC")}
    conn.execute("INSERT INTO incidents VALUES (?, ?, ?, ?, ?)",
                 (i["id"], i["type"], i["status"], i.get("proposal_id"), dumps(i)))
    return i


def update_incident(conn, i: dict) -> None:
    conn.execute("UPDATE incidents SET status = ?, proposal_id = ?, body_json = ? WHERE id = ?",
                 (i["status"], i.get("proposal_id"), dumps(i), i["id"]))


def get_incident(conn, incident_id: str) -> dict | None:
    return _get_doc(conn, "incidents", incident_id)


def list_incidents(conn, status: str | None = None) -> list[dict]:
    where, params = ("status = ?", (status,)) if status else ("1=1", ())
    return _list_docs(conn, "incidents", where, params)


def incident_scenarios(conn) -> list[dict]:
    """E01…E06 tal com vénen dels CSV."""
    return _list_docs(conn, "incident_scenarios")


# --- sol·licituds
def insert_request(conn, r: dict) -> dict:
    r = {**r, "id": r.get("id") or next_id(conn, "SOL")}
    if r.get("appointment_id") and not r.get("appointment_snapshot"):
        # La cita tal com era quan es va demanar: si després es mou, el missatge del participant no canvia
        a = get_appointment(conn, r["appointment_id"])
        if a:
            r["appointment_snapshot"] = {"id": a["id"], "activity_name": a["activity_name"], "date": a["date"],
                                         "start": a["start"], "end": a["end"]}
    conn.execute("INSERT INTO requests VALUES (?, ?, ?, ?, ?)",
                 (r["id"], r["participant_id"], r["status"], r["created_at"], dumps(r)))
    return r


def update_request(conn, r: dict) -> None:
    conn.execute("UPDATE requests SET status = ?, body_json = ? WHERE id = ?", (r["status"], dumps(r), r["id"]))


def get_request(conn, request_id: str) -> dict | None:
    return _get_doc(conn, "requests", request_id)


def list_requests(conn, status: str | None = None, participant_id: str | None = None) -> list[dict]:
    where, params = ["1=1"], []
    if status:
        where.append("status = ?"); params.append(status)
    if participant_id:
        where.append("participant_id = ?"); params.append(participant_id)
    return _list_docs(conn, "requests", " AND ".join(where), params, order="created_at DESC")


# --- alertes
def insert_alert(conn, a: dict) -> dict:
    a = {**a, "id": a.get("id") or next_id(conn, "AL")}
    conn.execute("INSERT INTO alerts VALUES (?, ?, ?, ?, ?)",
                 (a["id"], a["status"], a["priority"], a["created_at"], dumps(a)))
    return a


def update_alert(conn, a: dict) -> None:
    conn.execute("UPDATE alerts SET status = ?, priority = ?, body_json = ? WHERE id = ?",
                 (a["status"], a["priority"], dumps(a), a["id"]))


def list_alerts(conn, status: str | None = None, section: str | None = None) -> list[dict]:
    """Ordenades per prioritat. Amb section, només les que afecten recursos de la secció."""
    where, params = ("status = ?", (status,)) if status else ("1=1", ())
    items = _list_docs(conn, "alerts", where, params, order="priority, created_at")
    if section:
        mine = {r["id"] for r in resources(conn, section)}
        items = [a for a in items if mine & set(a.get("resource_ids", []))]
    return items


# --- historial
def insert_changelog(conn, entry: dict) -> dict:
    """entry pot portar participant_id (per filtrar l'historial d'un participant)."""
    e = {**entry, "id": entry.get("id") or next_id(conn, "LOG")}
    conn.execute("INSERT INTO changelog VALUES (?, ?, ?, ?, ?, ?)",
                 (e["id"], e["at"], e["actor"], e["entity"]["type"], e["entity"]["id"], dumps(e)))
    return e


def list_changelog(conn, entity_type: str | None = None, entity_id: str | None = None,
                   actor: str | None = None, participant_id: str | None = None,
                   resource_id: str | None = None) -> list[dict]:
    """La més recent primer."""
    where, params = ["1=1"], []
    if entity_type:
        where.append("entity_type = ?"); params.append(entity_type)
    if entity_id:
        where.append("entity_id = ?"); params.append(entity_id)
    if actor:
        where.append("actor = ?"); params.append(actor)
    if participant_id:
        where.append("(json_extract(body_json, '$.participant_id') = ? OR entity_id = ?)")
        params += [participant_id, participant_id]
    if resource_id:
        where.append("(entity_id = ? OR body_json LIKE ?)"); params += [resource_id, f'%"{resource_id}"%']
    return _list_docs(conn, "changelog", " AND ".join(where), params, order="at DESC, id DESC")


# --- notificacions
def insert_notification(conn, n: dict) -> dict:
    n = {**n, "id": n.get("id") or next_id(conn, "NOT")}
    conn.execute("INSERT INTO notifications VALUES (?, ?, ?, ?)", (n["id"], n["to"], n["at"], dumps(n)))
    return n


def list_notifications(conn, to: str | None = None) -> list[dict]:
    where, params = ("recipient = ?", (to,)) if to else ("1=1", ())
    return _list_docs(conn, "notifications", where, params, order="at DESC, id DESC")
