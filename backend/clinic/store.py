"""Registres de visita, esdeveniments adversos (AE) i medicació concomitant a SQLite.

Un registre és d'un participant, una visita i una secció (el professional que la fa). Va d'esborrany a validat; un
cop validat no es toca, només s'esmena (reobrint-lo amb motiu, que queda a l'historial). Els AE i la medicació són
del participant i passen d'una visita a l'altra: s'actualitzen quan es valida un registre.
"""
from __future__ import annotations

from datetime import date, timedelta

from backend.db.connection import dumps, loads

DDL = """
CREATE TABLE IF NOT EXISTS visit_records (
    id             TEXT PRIMARY KEY,
    participant_id TEXT NOT NULL,
    visit_id       TEXT NOT NULL,
    section        TEXT NOT NULL,
    status         TEXT NOT NULL CHECK (status IN ('draft', 'validated')),
    updated_at     TEXT NOT NULL,
    body_json      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_visit_records_participant ON visit_records(participant_id);
CREATE TABLE IF NOT EXISTS clinical_items (
    id             TEXT PRIMARY KEY,
    participant_id TEXT NOT NULL,
    kind           TEXT NOT NULL CHECK (kind IN ('ae', 'med')),
    status         TEXT NOT NULL,
    body_json      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_clinical_items_participant ON clinical_items(participant_id);
"""


def ensure(conn) -> None:
    """Crea les taules si una BD antiga encara no les té (les noves ja les porta schema.sql)."""
    conn.executescript(DDL)


def record_id(pid: str, visit_id: str, section: str) -> str:
    return f"{pid}:{visit_id}:{section}"


def get_record(conn, pid: str, visit_id: str, section: str) -> dict | None:
    r = conn.execute("SELECT body_json FROM visit_records WHERE id = ?", (record_id(pid, visit_id, section),)).fetchone()
    return loads(r["body_json"]) if r else None


def save_record(conn, rec: dict) -> dict:
    conn.execute("INSERT OR REPLACE INTO visit_records VALUES (?, ?, ?, ?, ?, ?, ?)",
                 (rec["id"], rec["participant_id"], rec["visit_id"], rec["section"], rec["status"], rec["updated_at"],
                  dumps(rec)))
    return rec


def records(conn, pid: str, status: str | None = None) -> list[dict]:
    sql, params = "SELECT body_json FROM visit_records WHERE participant_id = ?", [pid]
    if status:
        sql += " AND status = ?"
        params.append(status)
    return [loads(r["body_json"]) for r in conn.execute(sql + " ORDER BY updated_at", params)]


def items(conn, pid: str, kind: str) -> list[dict]:
    return [loads(r["body_json"]) for r in conn.execute(
        "SELECT body_json FROM clinical_items WHERE participant_id = ? AND kind = ? ORDER BY id", (pid, kind))]


def next_item_id(conn, kind: str) -> str:
    n = conn.execute("SELECT COUNT(*) FROM clinical_items WHERE kind = ?", (kind,)).fetchone()[0] + 1
    while conn.execute("SELECT 1 FROM clinical_items WHERE id = ?", (f"{kind.upper()}-{n:03d}",)).fetchone():
        n += 1
    return f"{kind.upper()}-{n:03d}"


def save_item(conn, pid: str, kind: str, item: dict) -> dict:
    item = {**item, "id": item.get("id") or next_item_id(conn, kind), "participant_id": pid}
    item.pop("touched", None)
    conn.execute("INSERT OR REPLACE INTO clinical_items VALUES (?, ?, ?, ?, ?)",
                 (item["id"], pid, kind, item.get("status") or "active", dumps(item)))
    return item


def ready(appt_date: str, delay: dict) -> tuple[str, str]:
    """Quan estarà disponible el resultat d'una activitat feta aquell dia (result_delay del protocol)."""
    return (date.fromisoformat(appt_date) + timedelta(days=delay["days"])).isoformat(), delay["at"]
