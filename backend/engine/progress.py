"""Progrés del motor mentre planifica, per a la API (jobs amb polling).

El motor hi escriu (etapa, cada solució nova de CP-SAT) i la API el llegeix des d'un altre fil amb snapshot().
També porta la petició de parar: cada cerca de CP-SAT (la d'ara i les que queden) s'acaba en tenir la primera
solució, en lloc d'esgotar el temps buscant-ne de millors. No se'ls retalla el temps: si no trobessin cap solució,
el motor cauria al pla B (un participant cada vegada), que és pitjor. Així sempre surten les 3 alternatives.
"""
from __future__ import annotations

import threading
import time

class Progress:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._stop = threading.Event()
        self.t0 = time.monotonic()
        self.step, self.of = 0, 1
        self.stage_id, self.label = "start", "Preparant"
        self.first_solution_s: float | None = None
        self.solutions = 0
        self.current: dict = {}  # mètriques de la millor solució de l'etapa en curs

    def restart_clock(self) -> None:
        with self._lock:
            self.t0 = time.monotonic()

    # ------------------------------------------------------------------ escriu el motor
    def expect(self, steps: int) -> None:
        with self._lock:
            self.of = max(steps, self.step, 1)

    def stage(self, stage_id: str, label: str) -> None:
        with self._lock:
            self.step += 1
            self.of = max(self.of, self.step)
            self.stage_id, self.label, self.current = stage_id, label, {}

    def solution(self, metrics: dict) -> None:
        with self._lock:
            self.solutions += 1
            if self.first_solution_s is None:
                self.first_solution_s = round(time.monotonic() - self.t0, 1)
            self.current = metrics

    # ------------------------------------------------------------------ parar
    def stop(self) -> None:
        self._stop.set()

    @property
    def stopping(self) -> bool:
        return self._stop.is_set()

    # ------------------------------------------------------------------ llegeix la API
    def snapshot(self) -> dict:
        with self._lock:
            return {"stage": {"id": self.stage_id, "label": self.label, "step": self.step, "of": self.of},
                    "feasible_found": self.first_solution_s is not None, "first_solution_s": self.first_solution_s,
                    "solutions": self.solutions, "current": dict(self.current), "stopping": self.stopping,
                    "elapsed_s": round(time.monotonic() - self.t0, 1)}
