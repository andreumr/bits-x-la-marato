"""Motor de planificació conjunta (OR-Tools CP-SAT).

La API només crida propose(). Entrada: l'estat de backend.db.state.load_state(). Sortida: el nucli
d'una proposta amb la forma de docs/contracte-api.md:

    {"feasible": True, "alternatives": [{"profile", "label", "recommended", "metrics", "diff", "validation"}],
     "infeasibility": None}

Passos:
  1. aplicar la incidència / el canvi de franges / la sol·licitud sobre una còpia de l'estat;
  2. selecció i basal (visites fins a la de l'àncora) en ferm, tots els participants alhora, un cop per perfil;
     si no acaba a temps, pla B seqüencial per ordre de D0;
  3. seguiments com a cites provisionals, un model petit per participant (per ordre de D0), amb els recursos reals:
     franges lliures, cites dels altres i seguiments dels anteriors; fora del calendari carregat, sense recursos;
  4. diff, mètriques i comprovació amb el validador independent;
  5. si no hi ha solució: diagnòstic de la causa (mai s'aplica cap relaxació).
"""
from __future__ import annotations

import copy
from collections import defaultdict
from datetime import date, timedelta

from . import incidents, prechecks
from . import textos as T
from .progress import Progress
from .model import DAY, LABELS, Context, build_tasks, candidate_days, compact, protos_for, solve
from .validator import validate, violation_key

PROFILES = ["min_changes", "min_days", "earliest"]
COMPACT_S = 4.0   # segona passada (espera), per perfil
FOLLOWUP_S, FOLLOWUP_COMPACT_S = 5.0, 2.0  # seguiments d'un participant
ACTIVE = ("proposed", "confirmed", "done")


def propose(state: dict, reason: dict, participant_ids: list[str] | None = None,
            incident: dict | None = None, slot_change: dict | None = None, request: dict | None = None,
            time_limit_s: int = 45, move_others: bool = True, progress: Progress | None = None) -> dict:
    """Planifica (o replanifica) i retorna les alternatives dels 3 perfils, o la causa si no hi ha solució.

    reason: {"type": "initial_plan" | "incident" | "request" | "slot_change", "id", "text"}
    participant_ids: a qui planificar, de qualsevol estudi (None = tots els participants actius de tots els
        estudis). Les cites de la resta de participants ocupen els recursos compartits i no es mouen.
    request: {"appointment_id"} per a sol·licituds de canvi o anul·lació.
    move_others: en una planificació inicial que no cap amb les cites actuals dels altres, tornar-ho a provar
        deixant moure les seves cites en ferm (el mínim possible); la proposta ho explica a "notice".
    progress: on el motor informa de l'etapa i de cada solució; si s'hi demana parar, acaba amb el millor que té
        (la proposta porta "stopped": true).
    """
    progress = progress or Progress()
    base = copy.deepcopy(state)
    work = copy.deepcopy(state)
    if incident:
        incidents.apply_incident(work, incident)
    if slot_change:
        incidents.apply_slot_change(work, slot_change)
    if request:
        incidents.apply_request(work, request["appointment_id"])

    active = _active(work)
    initial = reason["type"] == "initial_plan"
    if participant_ids:
        pids = [p for p in participant_ids if p in active]  # mai un retirat
    elif initial:
        pids = active
    else:
        # Replanificar (incidència, sol·licitud, canvi de franges, activitat no realitzada) només toca qui ja té
        # cites: qui encara està pendent de planificar no entra, ni d'aquest estudi ni dels altres.
        planned = {a["participant_id"] for a in work["appointments"] if a["status"] != "cancelled"}
        if request:
            planned.add(next((a["participant_id"] for a in work["appointments"]
                              if a["id"] == request["appointment_id"]), None))
        pids = [p for p in active if p in planned]

    planner = _Planner(work, pids, progress)
    # passos previstos: prèvies + 3 perfils × (dies, espera) + seguiments de cada participant × 3 + validar × 3
    progress.expect(1 + 2 * len(PROFILES) + len(PROFILES) * len(pids) + len(PROFILES))
    progress.stage("prechecks", "Comprovacions prèvies")
    # 1. comprovacions prèvies: avisos que no aturen res (E08) i bloquejos que fan innecessari el motor (E09)
    warnings = prechecks.warnings(planner)
    blocked = prechecks.check(planner, incident)
    # 2. motor; 3. validador (més avall, per a cada alternativa)
    firm = None if blocked else planner.plan_firm(time_limit_s, initial=initial)
    notice = None
    if firm is None and initial and move_others and (others := _movable_others(work, pids)):
        # No hi cap amb les cites dels altres fixades: provar-ho deixant-les moure, amb el mínim de canvis.
        progress.stage("move_others", "No hi cap: es torna a provar movent el mínim de cites d'altres participants")
        wide = _Planner(work, pids + others, progress)
        if not prechecks.check(wide, incident) and (wfirm := wide.plan_firm(time_limit_s, initial=False)):
            notice = {"kind": "moves_other_participants", "planned": list(pids),
                      "reason": blocked["cause"] if blocked else
                      "Amb les cites que ja tenen els altres participants no hi ha cap agenda vàlida."}
            planner, firm = wide, wfirm
    if firm is None:
        progress.stage("diagnose", "Buscant la causa")
        return {"feasible": False, "alternatives": [], "infeasibility": blocked or planner.diagnose(incident),
                "warnings": warnings}

    alternatives = []
    base_violations = {violation_key(v) for v in validate(base)}
    for profile, res in firm.items():
        placements = dict(res.placements)
        planner.unscheduled = []
        placements.update(planner.plan_followups(res, LABELS[profile]))
        unscheduled = planner.unscheduled
        progress.stage("validate", f"Perfil «{LABELS[profile]}»: validador")
        diff = planner.diff(placements)
        # Agenda resultant sobre l'estat AMB la incidència; només compten les infraccions que no hi eren abans.
        final = planner.apply(work, diff)
        new_violations = [v for v in validate(final) if violation_key(v) not in base_violations]
        alternatives.append({
            "profile": profile, "label": LABELS[profile], "recommended": False,
            "metrics": planner.metrics(final, diff, res.d0),
            "diff": diff,
            "unscheduled": unscheduled,  # seguiments que no hi caben: no tenen cita, i se n'explica el motiu
            "validation": {"ok": not new_violations, "violations": new_violations[:10],
                           "solver": res.status, "plan": res.objective.get("plan", "joint")},
        })
    if request:
        # Garantia final, independent del motor: la cita de la sol·licitud ha de canviar de dia (o anul·lar-se).
        # Una alternativa que la deixa on era, o el mateix dia, no respon a la sol·licitud i no es proposa.
        rid = request["appointment_id"]
        orig = next(a for a in base["appointments"] if a["id"] == rid)
        alternatives = [a for a in alternatives if _answers_request(a["diff"], rid, orig["date"])]
        if not alternatives:
            return {"feasible": False, "alternatives": [], "warnings": warnings, "infeasibility": {
                "cause": f"No hi ha cap altre dia possible per a la cita de {orig['participant_id']} del "
                         f"{T.data(orig['date'])}: el motor només la podia deixar on era.",
                "blocking": {"resources": [], "rules": []}, "affected": [orig["participant_id"]],
                "suggestions": ["Obrir franges en altres dies o ampliar la disponibilitat del participant",
                                "Rebutjar la sol·licitud amb el motiu"]}}
    rec = "min_days" if initial and not notice else "min_changes"
    for a in alternatives:
        a["recommended"] = a["profile"] == rec
    alternatives.sort(key=lambda a: PROFILES.index(a["profile"]))
    core = {"feasible": True, "alternatives": alternatives, "infeasibility": None, "warnings": warnings}
    if progress.stopping:
        core["stopped"] = True  # s'ha parat abans d'acabar d'optimitzar: les alternatives són vàlides però no òptimes
    if notice:
        core["notice"] = _notice(work, notice, next(a for a in alternatives if a["recommended"]))
    return core


def _answers_request(diff: list[dict], appointment_id: str, old_date: str) -> bool:
    """La cita sol·licitada surt del dia on era: es mou a un altre dia o s'anul·la."""
    d = next((x for x in diff if x.get("appointment_id") == appointment_id), None)
    return bool(d) and (d["action"] == "cancel" or (d["action"] == "move" and d["after"]["date"] != old_date))


def _active(state: dict) -> list[str]:
    """Participants actius d'estudis amb protocol publicat (els d'un estudi encara en esborrany no es planifiquen)."""
    return [p["id"] for p in state["participants"]
            if p["status"] not in ("not_eligible", "finished", "withdrawn") and p["study_id"] in state["protocols"]]


def _movable_others(state: dict, pids: list[str]) -> list[str]:
    """Participants que no es planifiquen ara i tenen cites en ferm que encara es podrien moure."""
    first = (date.fromisoformat(state["today"]) + timedelta(days=1)).isoformat()
    mine, active = set(pids), set(_active(state))
    return sorted({a["participant_id"] for a in state["appointments"]
                   if a["participant_id"] not in mine and a["participant_id"] in active
                   and a["status"] in ("proposed", "confirmed") and not a.get("provisional") and a["date"] >= first})


def _notice(state: dict, notice: dict, alt: dict) -> dict:
    """Explica que la proposta mou cites d'altres participants (i de quins estudis) per fer lloc als nous."""
    study = {p["id"]: p["study_id"] for p in state["participants"]}
    planned = set(notice["planned"])
    moved = [d for d in alt["diff"] if d["participant_id"] not in planned and d["action"] in ("move", "cancel")
             and not (d.get("before") or {}).get("provisional") and not (d.get("after") or {}).get("provisional")]
    by_study: dict[str, set] = defaultdict(set)
    for d in moved:
        by_study[study[d["participant_id"]]].add(d["participant_id"])
    new_studies = sorted({study[p] for p in planned})
    where = "; ".join(f"{s} ({', '.join(sorted(ps))})" for s, ps in sorted(by_study.items()))
    text = (f"No hi ha agenda per a {', '.join(new_studies)} sense moure cites ja planificades. {notice['reason']} "
            + (f"Aquesta proposta mou {len(moved)} {'cita' if len(moved) == 1 else 'cites'} en ferm d'altres "
               f"participants per fer-hi lloc: {where}. La resta de cites i els D0 ja validats no canvien."
               if moved else "Aquesta proposta només mou seguiments provisionals d'altres participants."))
    return {"kind": notice["kind"], "text": text, "planned_studies": new_studies,
            "moved_appointments": len(moved),
            "moved_participants": {s: sorted(ps) for s, ps in sorted(by_study.items())}}


class _Planner:
    def __init__(self, state: dict, pids: list[str], progress: Progress | None = None):
        """pids pot barrejar participants de diversos estudis: cadascun es planifica amb el seu protocol."""
        self.state, self.pids = state, pids
        self.progress = progress or Progress()
        self.participants = {p["id"]: p for p in state["participants"]}
        self.protos = protos_for(state, pids)  # pid -> Proto
        self.groups = {g["id"]: g["name"] for g in state["catalog"]["resource_groups"]}
        today = date.fromisoformat(state["today"])
        d0_max = max(date.fromisoformat(self.participants[p]["d0_max"]) for p in pids)
        firm_hi = max((pr.windows.get(v, (0, 0))[1] for pr in self.protos.values() for v in pr.firm), default=0)
        self.ctx = Context(state, (d0_max - today).days + firm_hi + 2)
        self.d0_range = {}
        for pid in pids:
            p = self.participants[pid]
            if p.get("d0"):
                d = self.ctx.idx(p["d0"])
                self.d0_range[pid] = (d, d)
            else:
                self.d0_range[pid] = (self.ctx.idx(p["d0_min"]), self.ctx.idx(p["d0_max"]))
        self._fu_cache: dict = {}

    # ------------------------------------------------------------------ ocupació d'altres cites
    def _occupied(self, ctx: Context, exclude_pids: set[str], whole: bool = False) -> list[tuple[str, int, int]]:
        """Recursos ocupats per cites que no es replanifiquen ara (de qualsevol estudi), seguiments provisionals
        inclosos: també reserven recurs. whole: sense tallar a l'horitzó de ctx (per als seguiments)."""
        out = []
        for a in self.state["appointments"]:
            if a["status"] not in ACTIVE:
                continue
            pid = a["participant_id"]
            if pid in exclude_pids and (a["visit_id"] in self.protos[pid].firm or a.get("provisional")):
                continue  # es torna a planificar ara
            d = ctx.idx(a["date"])
            if 0 <= d and (whole or d < ctx.H):
                s = d * DAY + _u(a["start"])
                e = d * DAY + _u(a["end"]) + ctx.buffer
                out += [(r, s, e) for r in a["resource_ids"]]
        return out

    # ------------------------------------------------------------------ selecció i basal
    def plan_firm(self, time_limit_s: float, initial: bool) -> dict | None:
        tasks = build_tasks(self.ctx, self.protos, self.pids, "firm", provisional=False)
        occupied = self._occupied(self.ctx, set(self.pids))
        # 1a passada: dies i hores (amb menys de ~15 s per perfil, el màxim de dies empitjora clarament).
        # 2a passada (compact, COMPACT_S més per perfil): mateixos dies, menys espera.
        per_profile = max(5.0, time_limit_s / len(PROFILES))
        results, hint = {}, None
        for profile in (["min_days", "earliest", "min_changes"] if initial else PROFILES):
            self.progress.stage("days", f"Perfil «{LABELS[profile]}»: triant els dies")
            res = solve(self.ctx, self.protos, tasks, self.d0_range, profile, occupied=occupied,
                        time_limit=per_profile, hint=hint, progress=self.progress)
            if res.status == "infeasible":
                return None
            if res.status == "unknown":
                res = self._sequential(profile, per_profile)
                if res is None:
                    return None
            # Segona passada: mateixos dies, hores reajustades per reduir l'espera entre proves
            self.progress.stage("wait", f"Perfil «{LABELS[profile]}»: reduint l'espera")
            res = compact(self.ctx, self.protos, tasks, res, time_limit=COMPACT_S, occupied=occupied,
                          progress=self.progress)
            results[profile] = res
            hint = {k: (p["u"], p["resource_ids"]) for k, p in res.placements.items()}
        return results

    def _sequential(self, profile: str, time_limit: float):
        """Pla B: un participant cada vegada, per ordre de D0 preferit, amb els anteriors fixats."""
        order = sorted(self.pids, key=lambda p: self.participants[p]["d0_preferred"] or "")
        occupied = self._occupied(self.ctx, set(self.pids))
        placements, d0 = {}, {}
        for pid in order:
            tasks = build_tasks(self.ctx, self.protos, [pid], "firm", provisional=False)
            res = solve(self.ctx, self.protos, tasks, {pid: self.d0_range[pid]}, profile, occupied=occupied,
                        progress=self.progress,
                        time_limit=max(2.0, time_limit / len(order)))
            if res.status not in ("optimal", "feasible"):
                return None
            placements.update(res.placements)
            d0.update(res.d0)
            for p in res.placements.values():
                s = p["u"]
                e = s + (_u(p["end"]) - _u(p["start"])) + self.ctx.buffer
                occupied += [(r, s, e) for r in p["resource_ids"]]
        from .model import Result
        return Result("feasible", placements, d0, {"plan": "sequential"})

    # ------------------------------------------------------------------ seguiments provisionals
    def plan_followups(self, firm, label: str = "") -> dict:
        """Seguiments de tots, un participant cada vegada: cadascun veu les cites en ferm (les d'ara i les dels altres)
        i els seguiments dels anteriors, així cap recurs queda ocupat dues vegades.

        Primer per ordre de D0. Si a algú no li cap alguna visita, es torna a provar posant primer els que no
        hi cabien (els que tenen menys marge). Si tot i així una visita no hi cap, no s'inventa cap cita: es deixa
        sense programar i self.unscheduled n'explica el motiu (el retorna propose a cada alternativa)."""
        pids = [p for p in self.pids if self.protos[p].followup and firm.d0.get(p)
                and any(k[0] == p for k in firm.placements)]
        order0 = sorted(pids, key=lambda q: (firm.d0[q], q))
        best, tried, order = None, set(), order0
        for _ in range(3):
            tried.add(tuple(order))
            out, missing = self._followups_pass(firm, order, label)
            if best is None or len(missing) < len(best[1]):
                best = (out, missing)
            if not missing:
                break
            failed = list(dict.fromkeys(m["participant_id"] for m in missing))
            order = failed + [p for p in order0 if p not in failed]
            if tuple(order) in tried:
                break
        self.unscheduled = best[1] if best else []
        return best[0] if best else {}

    def _followups_pass(self, firm, order: list[str], label: str) -> tuple[dict, list[dict]]:
        buf = self.ctx.buffer
        occupied = self._occupied(self.ctx, set(self.pids), whole=True)
        occupied += [(r, p["u"], p["u"] + _u(p["end"]) - _u(p["start"]) + buf)
                     for p in firm.placements.values() for r in p["resource_ids"]]
        out, missing = {}, []
        for pid in order:
            d0 = firm.d0[pid]
            last = max((p for k, p in firm.placements.items() if k[0] == pid), key=lambda p: (p["date"], p["end"]))
            self.progress.stage("followups", (f"Perfil «{label}»: " if label else "") + f"seguiments de {pid}")
            key = (pid, d0, last["date"], last["end"], hash(frozenset(occupied)))
            if key not in self._fu_cache:
                self._fu_cache[key] = self._followups_for(pid, d0, last, occupied)
            fu, reserved, why = self._fu_cache[key]
            out.update(fu)
            missing += why
            occupied += [(r, p["u"], p["u"] + _u(p["end"]) - _u(p["start"]) + buf)
                         for k, p in fu.items() if k in reserved for r in p["resource_ids"]]
        return out, missing

    def _loaded_until(self) -> dict[str, str]:
        """Grup de recursos -> última data amb calendari carregat (de qualsevol dels seus recursos)."""
        if not hasattr(self, "_loaded"):
            by_res: dict[str, str] = {}
            for s in self.state["catalog"]["calendar_slots"]:
                by_res[s["resource_id"]] = max(by_res.get(s["resource_id"], ""), s["date"])
            self._loaded = {g: max((by_res.get(r, "") for r in rs), default="") for g, rs in self.ctx.by_group.items()}
        return self._loaded

    def _followups_for(self, pid: str, d0: str, last: dict, occupied: list) -> tuple[dict, set, list[dict]]:
        """(cites provisionals, claus que reserven recurs, visites que no hi caben amb el motiu).

        Totes les visites juntes amb recursos reals; si no hi caben, visita a visita. Una visita que cau sencera
        després del calendari carregat d'algun recurs que necessita es col·loca sense recursos (encara no se sap si hi
        haurà lloc; el validador no la comprova fins que hi hagi calendari)."""
        today = date.fromisoformat(self.state["today"])
        proto = self.protos[pid]
        hi = max(proto.windows.get(v, (0, 0))[1] for v in proto.followup)
        ctx = Context(self.state, (date.fromisoformat(d0) - today).days + hi + 2)
        tasks = build_tasks(ctx, self.protos, [pid], "followup", provisional=True)
        d = ctx.idx(d0)
        after = {pid: ctx.idx(last["date"]) * DAY + _u(last["end"])}
        prov = lambda placements: {k: {**p, "provisional": True} for k, p in placements.items()}  # noqa: E731

        res = solve(ctx, self.protos, tasks, {pid: (d, d)}, "min_changes", after=after, occupied=occupied,
                    time_limit=FOLLOWUP_S, progress=self.progress)
        if res.status in ("optimal", "feasible"):
            res = compact(ctx, self.protos, tasks, res, time_limit=FOLLOWUP_COMPACT_S, after=after,
                          occupied=occupied, progress=self.progress)
            return prov(res.placements), set(res.placements), []

        loaded = self._loaded_until()
        out, reserved, missing = {}, set(), []
        occ = list(occupied)
        for v in proto.followup:
            vt = [t for t in tasks if t.visit == v]
            if not vt:
                continue
            lo, _hi = proto.windows.get(v, (0, 0))
            beyond = any(ctx.iso(d + lo) > loaded.get(g, "") for t in vt for g in t.groups)
            kw = {"use_resources": not beyond, "after": after, "progress": self.progress}
            if not beyond:
                kw["occupied"] = occ
            r = solve(ctx, self.protos, vt, {pid: (d, d)}, "min_changes", time_limit=FOLLOWUP_S, **kw)
            if r.status not in ("optimal", "feasible"):
                missing.append(self._why_unscheduled(pid, v, ctx, vt, d, after, occ))
                continue
            r = compact(ctx, self.protos, vt, r, time_limit=FOLLOWUP_COMPACT_S, **kw)
            out.update(prov(r.placements))
            if not beyond:
                reserved |= set(r.placements)
                occ += [(rid, p["u"], p["u"] + _u(p["end"]) - _u(p["start"]) + ctx.buffer)
                        for p in r.placements.values() for rid in p["resource_ids"]]
            after = {pid: max(ctx.idx(p["date"]) * DAY + _u(p["end"]) for p in r.placements.values())}
        return out, reserved, missing

    def _why_unscheduled(self, pid: str, v: str, ctx: Context, vt: list, d: int, after: dict, occ: list) -> dict:
        """Per què una visita de seguiment no hi cap, en paraules de la coordinació, i què es pot fer."""
        proto, p = self.protos[pid], self.participants[pid]
        lo, hi = proto.windows[v]
        lo_d, hi_d = max(d + lo, ctx.first_day), d + hi
        frm, to = ctx.iso(lo_d), ctx.iso(hi_d)
        when = T.periode(frm, to)
        vname = next((x.get("name") for x in proto.raw.get("visits", []) if x["id"] == v), None)
        visit = f"la visita {v}" + (f" ({vname})" if vname and vname != v else "")
        can = T.dies_setmana({a["weekday"] for a in p.get("availability", [])}) or "cap dia"
        act = lambda t: proto.acts[t.act]["name"]  # noqa: E731
        gname = lambda g: self.groups.get(g, g)  # noqa: E731
        base = {"participant_id": pid, "study_id": proto.study_id, "visit_id": v, "from": frm, "to": to,
                "title": f"No s'ha pogut programar {visit} de {pid}"}

        # 1. alguna prova no té cap dia possible: disponibilitat del participant o del recurs
        for t in vt:
            if candidate_days(ctx, t, lo_d, hi_d, use_resources=True):
                continue
            if not candidate_days(ctx, t, lo_d, hi_d, use_resources=False):
                return {**base, "kind": "participant",
                        "cause": f"{pid} no pot venir cap dia {when}, que és quan toca {visit} (pot venir {can}).",
                        "suggestions": [f"Ampliar la disponibilitat de {pid}"]}
            for g in t.groups:
                probe = copy.copy(t)
                probe.groups = [g]
                if candidate_days(ctx, probe, lo_d, hi_d, use_resources=True):
                    continue
                open_days = sorted({ctx.iso(x) for x in range(lo_d, hi_d + 1)
                                    for r in ctx.by_group.get(g, []) if ctx.free.get((r, x))})
                if not open_days:
                    cause = f"{act(t)} necessita {gname(g)}, que no té cap hora lliure {when}."
                    sugg = [f"Obrir franges de {gname(g)} {when}"]
                else:
                    cause = (f"{act(t)} necessita {gname(g)}, que {when} només té hores lliures "
                             f"{T.dies_concrets(open_days)}, i {pid} no pot venir aquests dies o a aquestes hores "
                             f"(pot venir {can}).")
                    sugg = [f"Ampliar la disponibilitat de {pid} per incloure algun d'aquests dies",
                            f"Obrir franges de {gname(g)} els dies que {pid} pot venir"]
                return {**base, "kind": "availability", "cause": cause, "suggestions": sugg}

        # 2. sense les reserves dels altres hi cabria: els dies possibles ja estan agafats
        alone = solve(ctx, self.protos, vt, {pid: (d, d)}, "min_changes", after=after, time_limit=3.0,
                      feasibility_only=True)
        if alone.status in ("optimal", "feasible"):
            scarce = min(vt, key=lambda t: len(candidate_days(ctx, t, lo_d, hi_d, use_resources=True)))
            days = [ctx.iso(x) for x in candidate_days(ctx, scarce, lo_d, hi_d, use_resources=True)]
            blame = None
            for g in dict.fromkeys(g for t in vt for g in t.groups):
                rs = set(ctx.by_group.get(g, []))
                r = solve(ctx, self.protos, vt, {pid: (d, d)}, "min_changes", after=after, time_limit=2.0,
                          occupied=[x for x in occ if x[0] not in rs], feasibility_only=True)
                if r.status in ("optimal", "feasible"):
                    blame = g
                    break
            who = f"{gname(blame)} ja està reservat" if blame else "els recursos que calen ja estan reservats"
            quan = (f"el {T.dies_concrets(days)}" if len(days) == 1 else f"els dies {T.dies_concrets(days)}")
            return {**base, "kind": "busy",
                    "cause": f"{when.capitalize()}, {pid} només pot fer {act(scarce)} {quan}. Amb això, la resta de "
                             f"{visit} no hi cap: {who} per a altres participants (d'aquest o d'altres estudis) "
                             f"les hores que quedarien.",
                    "suggestions": [f"Obrir franges extraordinàries de {gname(blame)} {when}" if blame else
                                    f"Obrir franges extraordinàries {when}",
                                    f"Ampliar la disponibilitat de {pid}",
                                    "Moure a mà algun seguiment d'un altre participant aquells dies"]}

        # 3. ni tan sols sense els altres: les regles de la visita amb la seva disponibilitat no hi caben
        rules = []
        for r in proto.rules:
            if r["type"] == "needs_result" and (r.get("visits", "*") == "*" or v in r.get("visits", [])):
                for req in r["requires"]:
                    delay = (proto.acts.get(req) or {}).get("result_delay")
                    if delay and any(t.act == req for t in vt):
                        rules.append(f"{proto.acts[r['activity']]['name']} ha d'esperar el resultat de "
                                     f"{proto.acts[req]['name']} ({delay['days']} dia{'s' if delay['days'] != 1 else ''})")
        if p.get("max_active_min_day"):
            rules.append(f"màxim {p['max_active_min_day']} min de proves al dia")
        extra = f" ({T.llista(rules)})" if rules else ""
        return {**base, "kind": "rules",
                "cause": f"Amb la disponibilitat de {pid} (pot venir {can}) i les regles de {visit}{extra}, "
                         f"no hi ha cap combinació de dies que funcioni {when}.",
                "suggestions": [f"Ampliar la disponibilitat de {pid}", "Revisar la finestra de la visita al protocol"]}

    # ------------------------------------------------------------------ diff
    def diff(self, placements: dict) -> list[dict]:
        visits = {}  # pid -> visites que es replanifiquen (en ferm, i els seguiments si se n'han calculat)
        for pid in self.pids:
            pr = self.protos[pid]
            with_fu = any(k[0] == pid and k[1] in pr.followup for k in placements)
            visits[pid] = set(pr.firm) | (set(pr.followup) if with_fu else set())
        existing = {}
        for a in self.state["appointments"]:
            if a["participant_id"] in visits and a["visit_id"] in visits[a["participant_id"]] and a["status"] in ACTIVE:
                existing[(a["participant_id"], a["visit_id"], a["activity_id"])] = a
        out = []
        for k, p in placements.items():
            after = {"date": p["date"], "start": p["start"], "end": p["end"], "resource_ids": p["resource_ids"]}
            if p.get("provisional"):
                after["provisional"] = True
            ex = existing.pop(k, None)
            base = {"participant_id": k[0], "visit_id": k[1], "activity_id": k[2]}
            if ex is None:
                out.append({"appointment_id": None, **base, "action": "create", "before": None, "after": after})
            elif (ex["date"], ex["start"], sorted(ex["resource_ids"])) != (p["date"], p["start"], sorted(p["resource_ids"])) \
                    or bool(ex.get("provisional")) != bool(p.get("provisional")):
                out.append({"appointment_id": ex["id"], **base, "action": "move",
                            "before": {"date": ex["date"], "start": ex["start"], "end": ex["end"],
                                       "resource_ids": ex["resource_ids"]}, "after": after})
        for k, ex in existing.items():  # cites que ja no calen
            if ex["status"] != "done":
                out.append({"appointment_id": ex["id"], "participant_id": k[0], "visit_id": k[1], "activity_id": k[2],
                            "action": "cancel", "before": {"date": ex["date"], "start": ex["start"], "end": ex["end"],
                                                           "resource_ids": ex["resource_ids"]}, "after": None})
        out.sort(key=lambda d: (d["participant_id"], (d["after"] or d["before"])["date"],
                                (d["after"] or d["before"])["start"]))
        return out

    @staticmethod
    def apply(state: dict, diff: list[dict]) -> dict:
        s = copy.deepcopy(state)
        by_id = {a["id"]: a for a in s["appointments"]}
        for n, d in enumerate(diff):
            if d["action"] == "create":
                s["appointments"].append({
                    "id": f"NEW{n}", "participant_id": d["participant_id"], "visit_id": d["visit_id"],
                    "activity_id": d["activity_id"], "date": d["after"]["date"], "start": d["after"]["start"],
                    "end": d["after"]["end"], "resource_ids": d["after"]["resource_ids"], "status": "proposed",
                    "provisional": bool(d["after"].get("provisional")), "proposal_id": None})
            elif d["action"] == "move":
                by_id[d["appointment_id"]].update({k: d["after"][k] for k in ("date", "start", "end", "resource_ids")},
                                                  provisional=bool(d["after"].get("provisional")))
            else:
                by_id[d["appointment_id"]]["status"] = "cancelled"
        return s

    # ------------------------------------------------------------------ mètriques
    def metrics(self, final: dict, diff: list[dict], d0: dict) -> dict:
        per = []
        for pid in self.pids:
            mine = [a for a in final["appointments"] if a["participant_id"] == pid and a["status"] in ACTIVE
                    and not a.get("provisional")]
            by_day = defaultdict(list)
            for a in mine:
                by_day[a["date"]].append(a)
            wait = 0
            for items in by_day.values():
                items.sort(key=lambda a: a["start"])
                wait += sum(_u(b["start"]) * 5 - _u(a["end"]) * 5 for a, b in zip(items, items[1:]))
            per.append({"participant_id": pid, "days": len(by_day), "wait_min": wait, "d0": d0.get(pid)})
        days = [x["days"] for x in per] or [0]
        devs = [abs((date.fromisoformat(d0[p]) - date.fromisoformat(self.participants[p]["d0_preferred"])).days)
                for p in self.pids if d0.get(p) and self.participants[p].get("d0_preferred")]
        planned = [a for a in final["appointments"] if a["participant_id"] in self.pids and a["status"] in ACTIVE]
        window_bad = {v["appointment_id"] for v in validate(final) if v["code"] == "window"}
        changed = [d for d in diff if d["action"] in ("move", "cancel")]
        resources = {r for d in diff for side in ("before", "after") if d.get(side) and not d[side].get("provisional")
                     for r in d[side]["resource_ids"]}
        return {
            "changed": len(changed),
            "participants_affected": len({d["participant_id"] for d in diff}),
            "resources_affected": len(resources),
            "max_days": max(days), "avg_days": round(sum(days) / len(days), 1), "total_days": sum(days),
            "avg_wait_min": round(sum(x["wait_min"] for x in per) / max(len(per), 1)),
            "in_window_pct": round(100 * (len(planned) - len(window_bad & {a["id"] for a in planned}))
                                   / max(len(planned), 1)),
            "max_d0_deviation_days": max(devs, default=0),
            "per_participant": per,
        }

    # ------------------------------------------------------------------ diagnòstic
    def diagnose(self, incident: dict | None) -> dict:
        """Busca què bloqueja: primer tasques sense cap dia possible, després relaxant un grup de recursos cada vegada."""
        ctx = self.ctx
        tasks = build_tasks(ctx, self.protos, self.pids, "firm", provisional=False)
        rule_of = lambda pid, v: self.protos[pid].window_rule.get(v)  # noqa: E731
        all_window_rules = sorted({r for pr in self.protos.values() for r in pr.window_rule.values()})
        empty_res, empty_part = defaultdict(set), defaultdict(set)
        for t in tasks:
            lo, hi = 0, ctx.H - 1
            wins = self.protos[t.pid].windows
            if t.visit in wins:
                lo = self.d0_range[t.pid][0] + wins[t.visit][0]
                hi = self.d0_range[t.pid][1] + wins[t.visit][1]
            if candidate_days(ctx, t, lo, hi, use_resources=True):
                continue
            if not candidate_days(ctx, t, lo, hi, use_resources=False):
                empty_part[(t.pid, t.visit)].add(t.act)
                continue
            for g in t.groups:
                probe = copy.copy(t)
                probe.groups = [g]
                if not candidate_days(ctx, probe, lo, hi, use_resources=True):
                    empty_res[g].add((t.pid, t.visit, t.act))

        if empty_res:
            groups = sorted(empty_res, key=lambda g: -len(empty_res[g]))
            g = groups[0]
            items = empty_res[g]
            acts = sorted({a for _, _, a in items})
            visits = sorted({v for _, v, _ in items})
            period = ""
            if incident and incident.get("date_from"):
                period = f" del {_human(incident['date_from'])} al {_human(incident.get('date_to') or incident['date_from'])}"
            name_of = {a: self.protos[p].acts[a]["name"] for p, _, a in items}
            names = ", ".join(f"{name_of[a]} ({a})" for a in acts)
            return {
                "cause": f"No hi ha cap franja de {self.groups.get(g, g)}{period} dins de les finestres de "
                         f"{', '.join(visits)}. {names} és obligatòria i no es pot programar.",
                "blocking": {"resources": sorted({r for gg in groups for r in ctx.by_group.get(gg, [])}),
                             "rules": sorted({rule_of(p, v) for p, v, _ in items if rule_of(p, v)})},
                "affected": sorted({p for gg in groups for p, _, _ in empty_res[gg]}),
                "suggestions": [f"Habilitar franges extraordinàries de {self.groups.get(g, g)}",
                                "Repartir les proves en més dies",
                                "Valorar un altre equip autoritzat"],
            }
        if empty_part:
            (pid, visit), acts = next(iter(empty_part.items()))
            return {
                "cause": f"{pid} no pot venir cap dia de la finestra de {visit} amb la disponibilitat actual.",
                "blocking": {"resources": [], "rules": [rule_of(pid, visit) or visit]},
                "affected": sorted({p for p, _ in empty_part}),
                "suggestions": ["Parlar amb el participant per ampliar la disponibilitat",
                                "Valorar un altre D0 dins del seu rang"],
            }

        # Algun participant no té solució ni tot sol (sense competir pels recursos)? Primer el de la incidència.
        target = incident.get("target_id") if incident else None
        for pid in sorted(self.pids, key=lambda p: p != target):
            alone = build_tasks(ctx, self.protos, [pid], "firm", provisional=False)
            res = solve(ctx, self.protos, alone, {pid: self.d0_range[pid]}, time_limit=3.0, feasibility_only=True)
            if res.status != "infeasible":
                continue
            bad = []
            for v in self.protos[pid].firm:
                one = build_tasks(ctx, self.protos, [pid], [v], provisional=False)
                r1 = solve(ctx, self.protos, one, {pid: self.d0_range[pid]}, time_limit=2.0, feasibility_only=True)
                if r1.status == "infeasible":
                    bad.append(v)
            p = self.participants[pid]
            days = ["dl", "dt", "dc", "dj", "dv", "ds", "dg"]
            avail = ", ".join(f"{days[a['weekday'] - 1]} {a['start']}-{a['end']}" for a in p["availability"])
            where = f"la visita {', '.join(bad)}" if bad else f"les visites {', '.join(self.protos[pid].firm)}"
            lo, hi = self.d0_range[pid]
            return {
                "cause": f"Amb la disponibilitat de {pid} ({avail}) no hi cap {where} dins de la seva finestra "
                         f"(D0 entre {ctx.iso(lo)} i {ctx.iso(hi)}, màxim {p.get('max_active_min_day')} min "
                         f"d'activitat al dia).",
                "blocking": {"resources": [], "rules": [rule_of(pid, v) for v in (bad or self.protos[pid].firm)
                                                        if rule_of(pid, v)]},
                "affected": [pid],
                "suggestions": ["Parlar amb el participant per ampliar la disponibilitat",
                                "Repartir la visita en més dies si el protocol ho permet"],
            }

        # Les cites d'altres participants (que no es replanifiquen ara) ocupen el que caldria?
        occupied = self._occupied(ctx, set(self.pids))
        if occupied:
            res = solve(ctx, self.protos, tasks, self.d0_range, time_limit=8.0, feasibility_only=True)
            if res.status in ("optimal", "feasible"):
                return {
                    "cause": "Hi hauria agenda si es poguessin moure cites d'altres participants, però en aquesta "
                             "replanificació estan fixades.",
                    "blocking": {"resources": [], "rules": []},
                    "affected": list(self.pids),
                    "suggestions": ["Replanificar conjuntament amb la resta de participants"],
                }

        # Cap participant és impossible per si sol: el conflicte és de capacitat. Relaxem un grup cada vegada.
        used = sorted({g for t in tasks for g in t.groups}, key=lambda g: len(ctx.by_group.get(g, [])))
        for g in used:
            relaxed = copy.deepcopy(self.state)
            ids = set(ctx.by_group.get(g, []))
            relaxed["catalog"]["calendar_slots"] = [s for s in relaxed["catalog"]["calendar_slots"] if s["resource_id"] not in ids]
            for d in range(ctx.H):
                relaxed["catalog"]["calendar_slots"] += [{"resource_id": r, "date": ctx.iso(d), "start": "07:00",
                                                          "end": "21:00", "status": "FREE", "reference": None} for r in ids]
            rctx = Context(relaxed, ctx.H)
            rtasks = build_tasks(rctx, self.protos, self.pids, "firm", provisional=False)
            res = solve(rctx, self.protos, rtasks, self.d0_range, occupied=self._occupied(rctx, set(self.pids)),
                        time_limit=8.0, feasibility_only=True)
            if res.status in ("optimal", "feasible"):
                users = sorted({t.pid for t in tasks if g in t.groups})
                return {
                    "cause": f"Les franges de {self.groups.get(g, g)} no són suficients per a tots els participants "
                             f"dins de les seves finestres.",
                    "blocking": {"resources": sorted(ids), "rules": all_window_rules},
                    "affected": users,
                    "suggestions": [f"Habilitar franges extraordinàries de {self.groups.get(g, g)}",
                                    "Repartir les proves en més dies"],
                }
        return {
            "cause": "Les regles del protocol i la disponibilitat actual no admeten cap agenda vàlida.",
            "blocking": {"resources": [], "rules": []},
            "affected": list(self.pids),
            "suggestions": ["Revisar les incidències obertes i la disponibilitat dels participants"],
        }


def _u(hhmm: str) -> int:
    return (int(hhmm[:2]) * 60 + int(hhmm[3:5])) // 5


def _human(iso: str) -> str:
    d = date.fromisoformat(iso)
    months = ["gener", "febrer", "març", "abril", "maig", "juny", "juliol", "agost", "setembre", "octubre",
              "novembre", "desembre"]
    return f"{d.day} de {months[d.month - 1]}"
