"""Connexió a SQLite.

La base de dades és data/assaighub.db (ignorada per git). ASSAIGHUB_DB permet fer servir un altre fitxer
(els tests en fan servir un de temporal).
"""
from __future__ import annotations

import json
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DB = ROOT / "data" / "assaighub.db"


def db_path() -> Path:
    return Path(os.environ.get("ASSAIGHUB_DB", DEFAULT_DB))


def connect(path: Path | str | None = None) -> sqlite3.Connection:
    # isolation_level=None: cada escriptura es desa sola, llevat que vagi dins de transaction()
    conn = sqlite3.connect(path or db_path(), check_same_thread=False, isolation_level=None)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


@contextmanager
def transaction(conn: sqlite3.Connection):
    """Tot o res: si alguna operació falla, no es desa cap canvi."""
    try:
        conn.execute("BEGIN")
        yield conn
        conn.execute("COMMIT")
    except BaseException:
        conn.execute("ROLLBACK")
        raise


def dumps(value) -> str:
    return json.dumps(value, ensure_ascii=False)


def loads(text: str | None):
    return None if text is None else json.loads(text)
