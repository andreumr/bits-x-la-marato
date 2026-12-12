"""Crea la base de dades des de zero amb les dades inicials de la demo.

    python -m backend.db.seed            (des de l'arrel; ho fa `make reset-demo`)

Llegeix data/generated/*.json (generats per l'importador) i protocols/*.json.
Les franges RESERVED del calendari es tornen FREE i s'uneixen amb les franges lliures del costat:
les reserves surten de la taula appointments, no del calendari.
"""
from __future__ import annotations

import json
import sqlite3
from pathlib import Path

from .connection import ROOT, connect, db_path, dumps, transaction

GEN = ROOT / "data" / "generated"
PROTOCOLS = ROOT / "protocols"
SCHEMA = Path(__file__).with_name("schema.sql")

# Primer número lliure de cada prefix d'ID que crea el sistema
ID_PREFIXES = ["PR", "AL", "SOL", "LOG", "NOT", "INC"]


def _load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def availability_slots(slots: list[dict]) -> list[dict]:
    """RESERVED -> FREE i unió de franges FREE contigües del mateix recurs i dia."""
    by_key: dict[tuple[str, str], list[dict]] = {}
    for s in slots:
        status = "FREE" if s["status"] == "RESERVED" else s["status"]
        ref = None if s["status"] == "RESERVED" else s.get("reference")
        by_key.setdefault((s["resource_id"], s["date"]), []).append({**s, "status": status, "reference": ref})
    out = []
    for key in sorted(by_key):
        merged: list[dict] = []
        for s in sorted(by_key[key], key=lambda x: x["start"]):
            last = merged[-1] if merged else None
            if last and last["status"] == s["status"] == "FREE" and last["end"] == s["start"]:
                last["end"] = s["end"]
            else:
                merged.append(dict(s))
        out.extend(merged)
    return out


def seed(conn: sqlite3.Connection) -> dict:
    catalog = _load(GEN / "catalog.json")
    participants = _load(GEN / "participants.json")["participants"]
    ops = _load(GEN / "operations.json")
    protocols = [_load(p) for p in sorted(PROTOCOLS.glob("*.json"))]

    conn.executescript(SCHEMA.read_text(encoding="utf-8"))
    with transaction(conn):
        # demo
        settings = {
            "today": catalog["planning_start"][:10],
            "planning_start": catalog["planning_start"],
            "timezone": catalog["timezone"],
            "post_buffer_min": catalog["post_buffer_min"],
            "building_transfer_min": catalog["building_transfer_min"],
            **{f"seq:{p}": 1 for p in ID_PREFIXES},
        }
        conn.executemany("INSERT INTO settings VALUES (?, ?)", [(k, dumps(v)) for k, v in settings.items()])

        # capa 1
        conn.executemany("INSERT INTO resource_groups VALUES (:id, :name, :section)", catalog["resource_groups"])
        conn.executemany(
            "INSERT INTO resources VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [(r["id"], r["group_id"], r["name"], r["building"], r["capacity"], dumps(r["usual_weekdays"]),
              r["usual_start"], r["usual_end"], r["section"]) for r in catalog["resources"]],
        )
        slots = availability_slots(catalog["calendar_slots"])
        conn.executemany(
            "INSERT INTO calendar_slots (resource_id, date, start, end, status, reference) "
            "VALUES (:resource_id, :date, :start, :end, :status, :reference)",
            slots,
        )
        conn.executemany("INSERT INTO closures VALUES (:date, :reason)", catalog["closures"])

        # capa 2
        for p in protocols:
            conn.execute("INSERT INTO studies VALUES (?, ?, ?, 'active')", (p["study_id"], p["name"], p.get("sponsor")))
            conn.execute(
                "INSERT INTO protocol_versions VALUES (?, ?, 'published', ?, ?, ?)",
                (p["study_id"], p["version"], settings["planning_start"], settings["planning_start"], dumps(p)),
            )

        # capa 3
        for p in participants:
            conn.execute(
                "INSERT INTO participants VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, NULL)",
                (p["id"], p["study_id"], p["status"], p["d0_preferred"], p["d0_min"], p["d0_max"],
                 p["max_active_min_day"], int(p["needs_companion_nps"]), dumps(p["attributes"]), p.get("preference")),
            )
            conn.executemany(
                "INSERT INTO participant_availability VALUES (?, ?, ?, ?)",
                [(p["id"], av["weekday"], av["start"], av["end"]) for av in p["availability"]],
            )

        # capa 4
        for a in ops["appointments"]:
            conn.execute(
                "INSERT INTO appointments VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)",
                (a["id"], a["participant_id"], a["visit_id"], a["activity_id"], a["date"], a["start"], a["end"],
                 dumps(a["resource_ids"]), a["status"], int(a["provisional"])),
            )
        conn.executemany("INSERT INTO incident_scenarios VALUES (?, ?)",
                         [(i["id"], dumps(i)) for i in ops["incidents"]])

    return {
        "resources": len(catalog["resources"]),
        "calendar_slots": len(slots),
        "participants": len(participants),
        "appointments": len(ops["appointments"]),
        "protocols": len(protocols),
    }


def reset(path: Path | str | None = None) -> dict:
    """Esborra la base de dades i la torna a crear amb les dades inicials."""
    path = Path(path or db_path())
    for suffix in ("", "-wal", "-shm", "-journal"):
        Path(f"{path}{suffix}").unlink(missing_ok=True)
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = connect(path)
    try:
        return seed(conn)
    finally:
        conn.close()


def reset_in_place(conn: sqlite3.Connection) -> dict:
    """Com reset(), però sobre una connexió oberta (POST /demo/reset amb l'API en marxa)."""
    tables = [r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table' "
                                         "AND name NOT LIKE 'sqlite_%'")]
    conn.execute("PRAGMA foreign_keys = OFF")
    for t in tables:
        conn.execute(f'DROP TABLE IF EXISTS "{t}"')
    conn.execute("PRAGMA foreign_keys = ON")
    return seed(conn)


if __name__ == "__main__":
    counts = reset()
    print(f"  {db_path().relative_to(ROOT)}: " + ", ".join(f"{v} {k}" for k, v in counts.items()))
