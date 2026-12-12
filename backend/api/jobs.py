"""Planificacions en segon pla amb progrés (polling).

    POST /studies/{id}/plan?async=true  (o POST /plan?async=true)  -> 202 Job
    GET  /jobs/{id}                                                -> Job (amb el progrés del motor)
    POST /jobs/{id}/stop                                           -> Job (acaba amb el millor que tingui)

Un sol fil de treball: CP-SAT ja fa servir 8 fils, i dues planificacions alhora només s'alentirien. La segona
queda en cua (status "queued"). Cada feina obre la seva connexió a la BD (la de la petició es tanca en respondre).
Els jobs viuen a memòria: si es reinicia la API, es perden (la proposta, si ja s'havia creat, és a la BD).
"""
from __future__ import annotations

import itertools
import threading
import traceback
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from typing import Callable

from backend.db.connection import connect
from backend.engine.progress import Progress

from .deps import ApiError

KEEP = 50  # jobs acabats que es recorden

_executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="planner")
_lock = threading.Lock()
_jobs: dict[str, "Job"] = {}
_ids = itertools.count(1)


class Job:
    def __init__(self, kind: str, label: str, work: Callable):
        self.id = f"JOB-{next(_ids):03d}"
        self.kind, self.label, self.work = kind, label, work
        self.status = "queued"  # queued | running | done | failed | cancelled
        self.created_at = datetime.now().isoformat(timespec="seconds")
        self.progress = Progress()
        self.proposal: dict | None = None
        self.error: dict | None = None
        self.done = threading.Event()

    def run(self) -> None:
        if self.progress.stopping:  # parat abans de començar
            self.status = "cancelled"
            self.done.set()
            return
        self.status = "running"
        self.progress.restart_clock()  # el temps compta des que comença, no des que va entrar a la cua
        conn = connect()
        try:
            self.proposal = self.work(conn, self.progress)
            self.status = "done"
        except ApiError as e:
            self.error = {"code": e.code, "message": e.message, "details": e.details}
            self.status = "failed"
        except Exception as e:  # noqa: BLE001 — l'error ha d'arribar al frontend, no quedar al fil
            traceback.print_exc()
            self.error = {"code": "internal", "message": f"{type(e).__name__}: {e}"}
            self.status = "failed"
        finally:
            conn.close()
            self.done.set()

    def stop(self) -> None:
        self.progress.stop()

    def snapshot(self) -> dict:
        out = {"id": self.id, "kind": self.kind, "label": self.label, "status": self.status,
               "created_at": self.created_at, **self.progress.snapshot()}
        if self.status == "queued":
            out["elapsed_s"] = 0.0
        if self.proposal is not None:
            out["proposal"] = self.proposal
        if self.error is not None:
            out["error"] = self.error
        return out


def start(kind: str, label: str, work: Callable, wait_s: float = 0.3) -> Job:
    """Posa la feina a la cua. work(conn, progress) -> Proposal. Espera wait_s perquè el que és immediat
    (precalculats, comprovacions que fallen) ja surti acabat a la primera resposta."""
    job = Job(kind, label, work)
    with _lock:
        _jobs[job.id] = job
        finished = [j for j in _jobs.values() if j.done.is_set()]
        for old in finished[:-KEEP] if len(finished) > KEEP else []:
            _jobs.pop(old.id, None)
    _executor.submit(job.run)
    job.done.wait(wait_s)
    return job


def get(job_id: str) -> Job | None:
    return _jobs.get(job_id)


def all_jobs(status: str | None = None) -> list[Job]:
    return [j for j in list(_jobs.values()) if not status or j.status == status]
