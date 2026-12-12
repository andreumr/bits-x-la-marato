"""Model CP-SAT: col·loca un conjunt de tasques (participant, visita, activitat) respectant totes les regles.

Eix de temps absolut en blocs de 5 min des del dia 0 (= state["today"]): u = dia * 288 + minut // 5.
Cada tasca té un inici s, un dia (one-hot z[dia]) i, si use_resources, un recurs de cada grup
(intervals opcionals de durada + marge). Les hores no FREE d'un recurs i les hores en què el participant
no pot venir són intervals fixos dins dels NoOverlap corresponents.
"""
from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass, field
from datetime import date, timedelta

from ortools.sat.python import cp_model

from .validator import eval_condition

UNIT = 5
DAY = 24 * 60 // UNIT
LABELS = {"earliest": "El més aviat possible", "min_days": "Menys dies a l'hospital", "min_changes": "Menys canvis"}


def _u(hhmm: str) -> int:
    return (int(hhmm[:2]) * 60 + int(hhmm[3:5])) // UNIT


def _u_ceil(hhmm: str) -> int:
    m = int(hhmm[:2]) * 60 + int(hhmm[3:5])
    return -(-m // UNIT)


def _hhmm(u: int) -> str:
    m = (u % DAY) * UNIT
    return f"{m // 60:02d}:{m % 60:02d}"


def _merge(intervals: list[tuple[int, int]]) -> list[tuple[int, int]]:
    out: list[list[int]] = []
    for a, b in sorted(intervals):
        if b <= a:
            continue
        if out and a <= out[-1][1]:
            out[-1][1] = max(out[-1][1], b)
        else:
            out.append([a, b])
    return [(a, b) for a, b in out]


def _complement(free: list[tuple[int, int]], lo: int, hi: int) -> list[tuple[int, int]]:
    out, cur = [], lo
    for a, b in _merge(free):
        a, b = max(a, lo), min(b, hi)
        if a > cur:
            out.append((cur, a))
        cur = max(cur, b)
    if cur < hi:
        out.append((cur, hi))
    return out


# ============================================================================ context (dades de l'estat)
class Context:
    def __init__(self, state: dict, horizon_days: int):
        cat = state["catalog"]
        self.state = state
        self.day0 = date.fromisoformat(state["today"])
        self.first_day = 1  # es planifica a partir de demà
        self.H = horizon_days
        self.buffer = cat.get("post_buffer_min", 10) // UNIT
        self.transfer = {k: v // UNIT for k, v in cat.get("building_transfer_min", {}).items()}
        self.resources = {r["id"]: r for r in cat["resources"]}
        self.by_group: dict[str, list[str]] = defaultdict(list)
        for r in cat["resources"]:
            self.by_group[r["group_id"]].append(r["id"])
        self.closed = {self.idx(c["date"]) for c in cat.get("closures", [])}
        self.free: dict[tuple[str, int], list[tuple[int, int]]] = defaultdict(list)  # (recurs, dia) -> minuts del dia (u)
        for s in cat["calendar_slots"]:
            if s["status"] == "FREE":
                d = self.idx(s["date"])
                if 0 <= d < self.H:
                    self.free[(s["resource_id"], d)].append((_u_ceil(s["start"]), _u(s["end"])))
        self.participants = {p["id"]: p for p in state["participants"]}
        self.pblocks: dict[str, list[tuple[int, int]]] = defaultdict(list)
        for b in state.get("participant_blocks", []):
            d = self.idx(b["date"])
            self.pblocks[b["participant_id"]].append((d * DAY + _u(b["start"]), d * DAY + _u_ceil(b["end"])))
        self.extra_delay = {(x["participant_id"], x["activity_id"], x.get("visit_id")): x["days"]
                            for x in state.get("result_delay_extra", [])}

    def idx(self, iso: str) -> int:
        return (date.fromisoformat(iso) - self.day0).days

    def iso(self, d: int) -> str:
        return (self.day0 + timedelta(days=d)).isoformat()

    def avail(self, pid: str, d: int) -> list[tuple[int, int]]:
        """Franges (u dins del dia) en què el participant pot venir el dia d."""
        if d in self.closed:
            return []
        wd = (self.day0 + timedelta(days=d)).isoweekday()
        return [(_u_ceil(a["start"]), _u(a["end"])) for a in self.participants[pid]["availability"] if a["weekday"] == wd]

    def participant_blocked(self, pid: str) -> list[tuple[int, int]]:
        out = []
        for d in range(self.H):
            out += [(d * DAY + a, d * DAY + b) for a, b in _complement(self.avail(pid, d), 0, DAY)]
        return _merge(out + self.pblocks[pid])

    def resource_blocked(self, rid: str) -> list[tuple[int, int]]:
        out = []
        for d in range(self.H):
            out += [(d * DAY + a, d * DAY + b) for a, b in _complement(self.free.get((rid, d), []), 0, DAY)]
        return _merge(out)


# ============================================================================ protocols
@dataclass
class Proto:
    """Protocol preparat per al motor. Cada participant planifica amb el del seu estudi (multi-estudi)."""
    study_id: str
    raw: dict
    acts: dict                    # id -> activitat
    rules: list
    windows: dict                 # visita -> (mín, màx) dies respecte de D0
    window_rule: dict             # visita -> id de la regla de finestra
    anchor: dict | None           # regla anchor (visita i activitat que defineixen D0)
    visit_order: list
    firm: list                    # visites fins a la de l'àncora: en ferm, reserven recursos
    followup: list                # la resta: seguiments provisionals


def prepare(protocol: dict) -> Proto:
    rules = protocol.get("rules", [])
    anchor = next((r for r in rules if r["type"] == "anchor"), None)
    order = [v["id"] for v in sorted(protocol["visits"], key=lambda v: v.get("order", 0))]
    cut = next((i for i, v in enumerate(order) if anchor and v == anchor["visit"]), len(order) - 1)
    return Proto(study_id=protocol.get("study_id", ""), raw=protocol, acts={a["id"]: a for a in protocol["activities"]},
                 rules=rules, windows={r["visit"]: (r["min"], r["max"]) for r in rules if r["type"] == "window"},
                 window_rule={r["visit"]: r["id"] for r in rules if r["type"] == "window"},
                 anchor=anchor, visit_order=order, firm=order[:cut + 1], followup=order[cut + 1:])


def protos_for(state: dict, pids) -> dict[str, Proto]:
    """pid -> Proto del seu estudi (un sol Proto per estudi)."""
    by_study = {}
    for sid, p in state["protocols"].items():
        by_study[sid] = prepare(p)
        by_study[sid].study_id = sid
    study = {p["id"]: p["study_id"] for p in state["participants"]}
    return {pid: by_study[study[pid]] for pid in pids}


def stage_visits(proto: Proto, visits) -> list[str]:
    """visits: "firm", "followup" o una llista explícita (es queda amb les que són del protocol)."""
    if isinstance(visits, str):
        return getattr(proto, visits)
    return [v for v in visits if v in proto.visit_order]


# ============================================================================ tasques
@dataclass
class Task:
    pid: str
    visit: str
    act: str
    dur: int                      # u
    groups: list[str]
    building: str | None
    rest: int                     # u
    provisional: bool = False
    existing: dict | None = None  # cita actual que correspon a aquesta tasca
    fixed: bool = False           # feta o passada: no es pot moure
    days: list[int] = field(default_factory=list)

    @property
    def key(self) -> tuple[str, str, str]:
        return (self.pid, self.visit, self.act)


def required_activities(protocol: dict, visit: str, attributes: dict) -> list[str]:
    conditions = {r["activity"]: r["expression"] for r in protocol.get("rules", []) if r["type"] == "condition"}
    out = []
    for e in protocol["soa"]:
        if e["visit"] != visit or e.get("mode") not in ("X", "O"):
            continue
        expr = e.get("condition") or conditions.get(e["activity"])
        if e["mode"] == "O" or expr:
            if not (expr and eval_condition(expr, attributes)):
                continue
        out.append(e["activity"])
    return out


def build_tasks(ctx: Context, protos: dict[str, Proto], pids: list[str], visits, provisional: bool) -> list[Task]:
    """protos: pid -> Proto. visits: "firm", "followup" o llista de visites (de cada protocol)."""
    existing = {}
    for a in ctx.state["appointments"]:
        if a["status"] in ("proposed", "confirmed", "done"):
            existing[(a["participant_id"], a["visit_id"], a["activity_id"])] = a
    tasks = []
    for pid in pids:
        proto = protos[pid]
        attrs = ctx.participants[pid].get("attributes", {})
        for v in stage_visits(proto, visits):
            for act_id in required_activities(proto.raw, v, attrs):
                a = proto.acts[act_id]
                room = ctx.by_group[a["resource_groups"][-1]][0] if ctx.by_group.get(a["resource_groups"][-1]) else None
                ex = existing.get((pid, v, act_id))
                tasks.append(Task(
                    pid=pid, visit=v, act=act_id, dur=a["duration_min"] // UNIT, groups=list(a["resource_groups"]),
                    building=ctx.resources[room]["building"] if room else None,
                    rest=(a.get("rest_after_min") or 0) // UNIT, provisional=provisional, existing=ex,
                    fixed=bool(ex and (ex["status"] == "done" or ctx.idx(ex["date"]) < ctx.first_day))))
    return tasks


# ============================================================================ dies possibles
def candidate_days(ctx: Context, t: Task, lo: int, hi: int, use_resources: bool) -> list[int]:
    """Dies on la tasca hi cap: disponibilitat del participant i, si cal, una franja de cada grup."""
    if t.fixed:
        return [ctx.idx(t.existing["date"])]
    out = []
    for d in range(max(lo, ctx.first_day), min(hi, ctx.H - 1) + 1):
        av = [(a, b) for a, b in ctx.avail(t.pid, d) if b - a >= t.dur]
        if not av:
            continue
        if use_resources:
            ok = True
            for g in t.groups:
                if not any(max(f0, a0) + t.dur <= a1 and max(f0, a0) + t.dur + ctx.buffer <= f1
                           for r in ctx.by_group.get(g, []) for f0, f1 in ctx.free.get((r, d), [])
                           for a0, a1 in av):
                    ok = False
                    break
            if not ok:
                continue
        out.append(d)
    return out


# ============================================================================ model
@dataclass
class Result:
    status: str                       # optimal | feasible | infeasible | unknown
    placements: dict                  # key -> {"date", "start", "end", "resource_ids"}
    d0: dict                          # pid -> data
    objective: dict


def solve(ctx: Context, protos: dict[str, Proto], tasks: list[Task], d0_range: dict[str, tuple[int, int]],
          profile: str = "min_days", use_resources: bool = True, occupied: list[tuple[str, int, int]] = (),
          after: dict[str, int] | None = None, time_limit: float = 20.0, hint: dict | None = None,
          feasibility_only: bool = False, fix_days: dict | None = None, keep: set | None = None,
          progress=None) -> Result:
    """protos: pid -> Proto (el protocol de l'estudi de cada participant; poden ser de diversos estudis).
    d0_range: pid -> (dia mín, dia màx) del D0 (iguals si ja està fixat).
    occupied: (recurs, u inici, u fi) de cites que no es planifiquen ara (amb marge inclòs).
    after: pid -> u mínima d'inici (fi de la visita anterior que no es planifica ara).
    fix_days: clau -> dia obligat; keep: claus que es queden on són (hora i recursos). Per a la segona passada
    (profile="compact"), que només reajusta les hores dins de cada dia.
    progress: engine.progress.Progress opcional; rep les mètriques de cada solució nova i pot parar la cerca."""
    m = cp_model.CpModel()
    by_key = {t.key: t for t in tasks}
    by_pid: dict[str, list[Task]] = defaultdict(list)
    for t in tasks:
        by_pid[t.pid].append(t)

    S, E, DAYV, Z, X = {}, {}, {}, {}, {}
    res_intervals: dict[str, list] = defaultdict(list)
    part_intervals: dict[str, list] = defaultdict(list)
    d0 = {}
    for pid, (lo, hi) in d0_range.items():
        d0[pid] = m.NewIntVar(lo, hi, f"d0_{pid}")

    # --- tasques: dia, inici, recursos
    for t in tasks:
        k = t.key
        lo_d, hi_d = 0, ctx.H - 1
        windows = protos[t.pid].windows
        if t.visit in windows and t.pid in d0_range:
            wl, wh = windows[t.visit]
            lo_d, hi_d = d0_range[t.pid][0] + wl, d0_range[t.pid][1] + wh
        t.days = candidate_days(ctx, t, lo_d, hi_d, use_resources)
        if fix_days is not None and k in fix_days:
            t.days = [fix_days[k]] if fix_days[k] in t.days else []
        is_fixed = t.fixed or (keep is not None and k in keep)
        if not t.days:
            return Result("infeasible", {}, {}, {"empty_task": k})
        starts = []
        for d in t.days:
            if is_fixed:
                u = d * DAY + _u(t.existing["start"])
                starts.append([u, u])
            else:
                starts += [[d * DAY + a, d * DAY + b - t.dur] for a, b in ctx.avail(t.pid, d) if b - a >= t.dur]
        s = m.NewIntVarFromDomain(cp_model.Domain.FromIntervals(starts), f"s_{k}")
        day = m.NewIntVarFromDomain(cp_model.Domain.FromValues(t.days), f"day_{k}")
        zs = {}
        for d in t.days:
            z = m.NewBoolVar(f"z_{k}_{d}")
            m.Add(day == d).OnlyEnforceIf(z)
            m.Add(s >= d * DAY).OnlyEnforceIf(z)
            m.Add(s < (d + 1) * DAY).OnlyEnforceIf(z)
            zs[d] = z
        m.AddExactlyOne(zs.values())
        S[k], E[k], DAYV[k], Z[k] = s, s + t.dur, day, zs
        part_intervals[t.pid].append(m.NewIntervalVar(s, t.dur, s + t.dur, f"pi_{k}"))
        if after and t.pid in after:
            m.Add(s >= after[t.pid])
        if use_resources:
            X[k] = {}
            for g in t.groups:
                cands = ctx.by_group[g]
                xs = []
                for r in cands:
                    x = m.NewBoolVar(f"x_{k}_{r}")
                    res_intervals[r].append(m.NewOptionalIntervalVar(s, t.dur + ctx.buffer, s + t.dur + ctx.buffer, x,
                                                                     f"ri_{k}_{r}"))
                    X[k][r] = x
                    xs.append(x)
                m.AddExactlyOne(xs)
            if is_fixed:
                for r in t.existing["resource_ids"]:
                    if r in X[k]:
                        m.Add(X[k][r] == 1)

    # --- recursos: capacitat 1, franges FREE, marge
    if use_resources:
        for r, ivs in res_intervals.items():
            fixed = [m.NewIntervalVar(a, b - a, b, f"rb_{r}_{a}") for a, b in ctx.resource_blocked(r)]
            fixed += [m.NewIntervalVar(a, b - a, b, f"ro_{r}_{a}") for rr, a, b in occupied if rr == r]
            m.AddNoOverlap(ivs + fixed)

    # --- participant: disponibilitat, tancaments, solapaments, trasllat i descans
    for pid, ivs in part_intervals.items():
        blocked = [m.NewIntervalVar(a, b - a, b, f"pb_{pid}_{a}") for a, b in ctx.participant_blocked(pid)]
        m.AddNoOverlap(ivs + blocked)

    def gap(a: Task, b: Task) -> int:
        move = ctx.transfer.get(f"{a.building}-{b.building}", 0) if a.building and b.building else 0
        return max(a.rest, move)

    must_precede: set[tuple] = set()
    for pid, ts in by_pid.items():
        proto = protos[pid]
        visits_here = [v for v in proto.visit_order if any(t.visit == v for t in ts)]
        for i, v0 in enumerate(visits_here):  # R12: visites en ordre
            for v1 in visits_here[i + 1:]:
                for a in ts:
                    for b in ts:
                        if a.visit == v0 and b.visit == v1:
                            must_precede.add((a.key, b.key))
        for r in proto.rules:  # ordre dins de la visita
            if r["type"] != "order":
                continue
            scope = r.get("visits", "*")
            for v in visits_here:
                if scope != "*" and v not in scope:
                    continue
                vt = [t for t in ts if t.visit == v]
                bef = [t for t in vt if (r["before"] == "*" and t.act != r["after"]) or t.act == r["before"]]
                aft = [t for t in vt if (r["after"] == "*" and t.act != r["before"]) or t.act == r["after"]]
                for a in bef:
                    for b in aft:
                        if a is not b:
                            must_precede.add((a.key, b.key))
        for i, a in enumerate(ts):
            for b in ts[i + 1:]:
                if (a.key, b.key) in must_precede:
                    m.Add(S[b.key] >= E[a.key] + gap(a, b))
                elif (b.key, a.key) in must_precede:
                    m.Add(S[a.key] >= E[b.key] + gap(b, a))
                else:
                    o = m.NewBoolVar(f"o_{a.key}_{b.key}")
                    m.Add(S[b.key] >= E[a.key] + gap(a, b)).OnlyEnforceIf(o)
                    m.Add(S[a.key] >= E[b.key] + gap(b, a)).OnlyEnforceIf(o.Not())

        # màxim de minuts actius al dia
        limit = ctx.participants[pid].get("max_active_min_day")
        if limit:
            days = sorted({d for t in ts for d in t.days})
            for d in days:
                terms = [t.dur * Z[t.key][d] for t in ts if d in Z[t.key]]
                if sum(t.dur for t in ts if d in Z[t.key]) > limit // UNIT:
                    m.Add(sum(terms) <= limit // UNIT)

    # --- D0, finestres, resultats, dies
    for t in tasks:
        proto = protos[t.pid]
        if t.pid in d0 and t.visit in proto.windows:
            wl, wh = proto.windows[t.visit]
            m.Add(DAYV[t.key] - d0[t.pid] >= wl)
            m.Add(DAYV[t.key] - d0[t.pid] <= wh)
        anchor = proto.anchor
        if anchor and t.visit == anchor["visit"] and t.act == anchor["activity"] and t.pid in d0:
            m.Add(DAYV[t.key] == d0[t.pid])
    for t in tasks:  # regles de resultats i de dies, amb les del protocol de cada participant
        proto = protos[t.pid]
        for r in proto.rules:
            if r["type"] == "needs_result":
                if t.act != r["activity"] or (r.get("visits", "*") != "*" and t.visit not in r["visits"]):
                    continue
                for req in r["requires"]:
                    src = by_key.get((t.pid, t.visit, req))
                    delay = proto.acts.get(req, {}).get("result_delay")
                    if src and delay:
                        days = delay["days"] + ctx.extra_delay.get((t.pid, req, t.visit),
                                                                   ctx.extra_delay.get((t.pid, req, None), 0))
                        m.Add(S[t.key] >= (DAYV[src.key] + days) * DAY + _u(delay["at"]))
            elif r["type"] == "day_relation":
                if t.act == r["a"] and (other := by_key.get((t.pid, t.visit, r["b"]))):
                    if r["relation"] == "same_day":
                        m.Add(DAYV[t.key] == DAYV[other.key])
                    else:
                        m.Add(DAYV[t.key] != DAYV[other.key])

    # --- canvis respecte de les cites actuals
    moved = []
    for t in tasks:
        if t.existing and not t.fixed:
            same = m.NewBoolVar(f"same_{t.key}")
            ex_start = ctx.idx(t.existing["date"]) * DAY + _u(t.existing["start"])
            m.Add(S[t.key] == ex_start).OnlyEnforceIf(same)
            if use_resources:
                for r in t.existing["resource_ids"]:
                    if r in X[t.key]:
                        m.Add(X[t.key][r] == 1).OnlyEnforceIf(same)
            weight = 3 if t.existing["status"] == "confirmed" else 1
            moved.append((weight, same.Not()))

    # --- objectiu
    watch: dict = {}  # mètriques per al progrés: nom -> (expressió, multiplicador)
    if profile == "compact":
        # Segona passada: els dies ja estan triats. Per a cada participant i dia, minimitzar el temps entre
        # l'inici de la primera prova i el final de l'última (= espera, perquè la durada de les proves és fixa).
        # Desempat: que el bloc del dia comenci aviat.
        spans, early = [], []
        for pid, ts in by_pid.items():
            per_day = defaultdict(list)
            for t in ts:
                per_day[t.days[0]].append(t)
            for d, group in per_day.items():
                first = m.NewIntVar(d * DAY, (d + 1) * DAY, f"first_{pid}_{d}")
                m.AddMinEquality(first, [S[t.key] for t in group])
                early.append(first - d * DAY)
                if len(group) > 1:
                    last = m.NewIntVar(d * DAY, (d + 1) * DAY, f"last_{pid}_{d}")
                    m.AddMaxEquality(last, [E[t.key] for t in group])
                    spans.append(last - first)
        m.Minimize(sum(spans) * (DAY * max(len(early), 1) + 1) + sum(early))
        watch = {"span_min": sum(spans) * UNIT}
    elif not feasibility_only:
        y_count = {}
        for pid, ts in by_pid.items():
            if all(t.provisional for t in ts):
                continue
            ys = []
            for d in sorted({d for t in ts for d in t.days}):
                y = m.NewBoolVar(f"y_{pid}_{d}")
                for t in ts:
                    if d in Z[t.key]:
                        m.AddImplication(Z[t.key][d], y)
                ys.append(y)
            y_count[pid] = sum(ys)
        max_days = m.NewIntVar(0, 400, "max_days")
        for c in y_count.values():
            m.Add(max_days >= c)
        total_days = sum(y_count.values()) if y_count else 0
        changes = sum(w * b for w, b in moved) if moved else 0
        dev = []
        for pid, var in d0.items():
            pref = ctx.participants[pid].get("d0_preferred")
            if pref and d0_range[pid][0] != d0_range[pid][1]:
                a = m.NewIntVar(0, 400, f"dev_{pid}")
                m.AddAbsEquality(a, var - ctx.idx(pref))
                dev.append(a)
        d0dev = sum(dev) if dev else 0
        starts = sum(S.values())  # el més aviat possible (dies i hores)
        n = max(len(tasks), 1)
        U = {"max_days": 60, "total_days": 60 * len(by_pid), "changes": 3 * n, "d0dev": 30 * len(d0),
             "starts": n * ctx.H * DAY}
        terms = {"max_days": max_days, "total_days": total_days, "changes": changes, "d0dev": d0dev, "starts": starts}
        order = {
            "min_days": ["max_days", "total_days", "changes", "d0dev"],
            "min_changes": ["changes", "max_days", "total_days", "d0dev"],
            "earliest": ["max_days", "changes", "starts"],
        }[profile]
        # lexicogràfic amb pesos; "starts" només com a desempat final (pes 1) si no hi és
        weight, expr = 1, 0
        if "starts" not in order:
            expr, weight = starts, U["starts"] + 1
        for name in reversed(order):
            expr = expr + weight * terms[name]
            weight *= U[name] + 1
        m.Minimize(expr)
        watch = {"days": True}

    if hint:
        for k, (u, rs) in hint.items():
            if k in S:
                m.AddHint(S[k], u)
                for r, x in X.get(k, {}).items():
                    m.AddHint(x, 1 if r in rs else 0)

    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = time_limit
    solver.parameters.num_workers = 8
    callback = _Watch(progress, watch, tasks, DAYV, S, ctx) if progress else None
    code = solver.Solve(m, callback)
    status = {cp_model.OPTIMAL: "optimal", cp_model.FEASIBLE: "feasible", cp_model.INFEASIBLE: "infeasible"}.get(
        code, "unknown")
    if status not in ("optimal", "feasible"):
        return Result(status, {}, {}, {})

    placements = {}
    for t in tasks:
        u = solver.Value(S[t.key])
        d = u // DAY
        if use_resources:
            rs = [r for g in t.groups for r in ctx.by_group[g] if solver.Value(X[t.key][r])]
        else:
            rs = [ctx.by_group[g][0] for g in t.groups]
        placements[t.key] = {"date": ctx.iso(d), "start": _hhmm(u), "end": _hhmm(u + t.dur), "resource_ids": rs,
                             "u": u}
    return Result(status, placements, {pid: ctx.iso(solver.Value(v)) for pid, v in d0.items()},
                  {"value": solver.ObjectiveValue() if not feasibility_only else None,
                   "bound": solver.BestObjectiveBound() if not feasibility_only else None,
                   "wall_s": round(solver.WallTime(), 1)})


class _Watch(cp_model.CpSolverSolutionCallback):
    """Avisa el Progress de cada solució nova (amb mètriques llegibles, no l'objectiu ponderat) i para la cerca
    quan s'ha demanat i ja n'hi ha una."""

    def __init__(self, progress, watch: dict, tasks, day_vars, start_vars, ctx):
        super().__init__()
        self.progress, self.watch = progress, watch
        self.tasks, self.day_vars, self.start_vars, self.ctx = tasks, day_vars, start_vars, ctx

    def on_solution_callback(self) -> None:
        metrics = {}
        if self.watch.get("days"):
            # Dies reals de la solució (no les variables y de l'objectiu, que fins que s'ajusten poden sobrar)
            days: dict[str, set] = defaultdict(set)
            changes = 0
            for t in self.tasks:
                d = self.Value(self.day_vars[t.key])
                if not t.provisional:
                    days[t.pid].add(d)
                if t.existing and (self.ctx.iso(d), self.Value(self.start_vars[t.key]) % DAY) != \
                        (t.existing["date"], _u(t.existing["start"])):
                    changes += 1
            if days:
                metrics.update(max_days=max(map(len, days.values())), total_days=sum(map(len, days.values())))
            metrics["changes"] = changes
        if "span_min" in self.watch:
            expr = self.watch["span_min"]
            metrics["span_min"] = expr if isinstance(expr, int) else int(self.Value(expr))
        self.progress.solution(metrics)
        if self.progress.stopping:
            self.StopSearch()


def compact(ctx: Context, protos: dict[str, Proto], tasks: list[Task], first: Result, time_limit: float = 10.0,
            use_resources: bool = True, **kw) -> Result:
    """Segona passada: mateixos dies i D0 que `first`; reajusta hores (i sala, si cal) per reduir l'espera.

    Les cites que la primera passada deixava on eren no es toquen, així no hi ha més canvis que abans.
    Si no troba res millor dins del temps, torna `first` tal qual."""
    if not first.placements:
        return first
    fix_days = {k: ctx.idx(p["date"]) for k, p in first.placements.items()}
    d0_range = {pid: (ctx.idx(d), ctx.idx(d)) for pid, d in first.d0.items()}
    keep = set()
    for t in tasks:
        p = first.placements.get(t.key)
        if t.existing and p and (t.existing["date"], t.existing["start"]) == (p["date"], p["start"]) and \
                (not use_resources or sorted(t.existing["resource_ids"]) == sorted(p["resource_ids"])):
            keep.add(t.key)
    hint = {k: (p["u"], p["resource_ids"]) for k, p in first.placements.items()}
    res = solve(ctx, protos, tasks, d0_range, "compact", use_resources=use_resources, time_limit=time_limit,
                hint=hint, fix_days=fix_days, keep=keep, **kw)
    if res.status not in ("optimal", "feasible"):
        return first
    return Result(first.status, res.placements, first.d0,
                  {**first.objective, "compact": res.status, "compact_s": res.objective.get("wall_s")})
