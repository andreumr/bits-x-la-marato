"""Comprovacions prèvies: abans del motor, sense CP-SAT (mil·lisegons).

Pipeline de planificació:  comprovacions prèvies  →  motor (CP-SAT)  →  validador.

Dos tipus de resultat:
  - check(): BLOQUEJA. Si falla, no s'executa el motor: es retorna el mateix format que el diagnòstic d'inviabilitat
    (`infeasibility`: cause, blocking, affected, suggestions, i `check` amb el tipus i les xifres). La API en fa una
    proposta inviable amb alerta crítica, igual que quan el motor no troba agenda.
      · E09 capacitat: per a cada grup de recursos i cada interval de dies [L, R], la durada (amb el marge de
        preparació) de les proves que per força han d'anar dins de [L, R] no pot superar el temps lliure dels
        recursos del grup aquests dies. És una condició necessària: si falla, segur que no hi ha agenda.
  - warnings(): NOMÉS AVISA. La planificació continua; la API en fa alertes informatives, sense proposta.
      · E08 calendari sense actualitzar: un recurs que cal no té cap franja carregada (ni lliure ni ocupada) a
        partir d'una data dins del període que cal planificar. Un dia sense franges enmig del calendari vol dir que
        el recurs no treballa; per això només compta el que falta al final. Un avís per recurs.

Les dues miren només les visites en ferm (selecció i basal), que són les que reserven recursos.
"""
from __future__ import annotations

from collections import defaultdict
from datetime import date

from .model import DAY, UNIT, build_tasks

_MONTHS = ["gener", "febrer", "març", "abril", "maig", "juny", "juliol", "agost", "setembre", "octubre",
           "novembre", "desembre"]


def _dia(iso: str) -> str:
    d = date.fromisoformat(iso)
    return f"{d.day} de {_MONTHS[d.month - 1]}"


def _el(iso: str) -> str:
    """«l'1 de febrer», «el 9 de febrer» (apòstrof davant d'1 i 11)."""
    return ("l'" if date.fromisoformat(iso).day in (1, 11) else "el ") + _dia(iso)


def _del(iso: str) -> str:
    """«de l'1 de febrer», «del 9 de febrer»."""
    return ("de l'" if date.fromisoformat(iso).day in (1, 11) else "del ") + _dia(iso)


def _al(iso: str) -> str:
    """«a l'1 de febrer», «al 9 de febrer»."""
    return ("a l'" if date.fromisoformat(iso).day in (1, 11) else "al ") + _dia(iso)


def _de(nom: str) -> str:
    return ("d'" if nom[:1].lower() in "aeiouhàèéíòóú" else "de ") + nom


def _hores(units: int) -> str:
    h = round(units * UNIT / 60 * 2) / 2
    return f"{h:g}".replace(".", ",") + " h"


def _tasks(planner):
    """Proves en ferm per planificar i la finestra de dies (lo, hi) de cadascuna."""
    ctx = planner.ctx
    tasks = [t for t in build_tasks(ctx, planner.protos, planner.pids, "firm", provisional=False) if not t.fixed]
    windows = {}
    for t in tasks:
        lo, hi = ctx.first_day, ctx.H - 1
        wins = planner.protos[t.pid].windows
        if t.visit in wins and t.pid in planner.d0_range:
            wl, wh = wins[t.visit]
            lo, hi = max(lo, planner.d0_range[t.pid][0] + wl), min(hi, planner.d0_range[t.pid][1] + wh)
        if lo <= hi:  # una finestra buida la diagnostica el motor
            windows[t.key] = (lo, hi)
    return [t for t in tasks if t.key in windows], windows


def check(planner, incident: dict | None = None) -> dict | None:
    """Primer problema que impedeix planificar (en format `infeasibility`) o None si es pot passar al motor.
    incident: la incidència ja aplicada a l'estat, si n'hi ha (per explicar-la a la causa)."""
    if blocked := anchor_window(planner):
        return blocked
    tasks, windows = _tasks(planner)
    return capacity(planner, tasks, windows, incident) if tasks else None


def anchor_window(planner) -> dict | None:
    """Protocol contradictori: l'activitat que defineix el D0 cau al dia 0, però la finestra de la seva visita no
    l'inclou. No té solució per a cap participant, sigui quina sigui la disponibilitat."""
    for pid in planner.pids:
        proto = planner.protos[pid]
        a = proto.anchor
        win = proto.windows.get(a["visit"]) if a else None
        if win and not win[0] <= 0 <= win[1]:
            who = sorted(p for p in planner.pids if planner.protos[p].study_id == proto.study_id)
            return {
                "cause": f"El protocol de {proto.study_id} és contradictori: {a['activity']} de la visita {a['visit']} "
                         f"defineix el D0 (hi cau just el dia 0), però la finestra de {a['visit']} és "
                         f"D0{win[0]:+d}..D0{win[1]:+d} i no inclou el dia 0. Cap participant d'aquest estudi pot tenir agenda.",
                "blocking": {"resources": [], "rules": [r for r in [proto.window_rule.get(a["visit"]), a.get("id")] if r]},
                "affected": who,
                "suggestions": [f"Corregir la finestra de {a['visit']} perquè inclogui el dia 0 (p. ex. D0-2..D0+2)",
                                "O canviar l'activitat que defineix el D0 a una visita la finestra de la qual inclogui el dia 0"],
                "check": {"kind": "anchor_window", "study": proto.study_id, "visit": a["visit"],
                          "activity": a["activity"], "window": list(win)},
            }
    return None


def warnings(planner) -> list[dict]:
    """Avisos que no impedeixen planificar (de moment, calendaris sense actualitzar)."""
    tasks, windows = _tasks(planner)
    return outdated_calendars(planner, tasks, windows) if tasks else []


# ---------------------------------------------------------------------------------------------------- E08
def outdated_calendars(planner, tasks, windows) -> list[dict]:
    """Un avís per cada recurs que cal i que no té el calendari carregat fins on fa falta."""
    ctx = planner.ctx
    last_loaded: dict[str, str] = {}
    for s in planner.state["catalog"]["calendar_slots"]:
        if s["date"] > last_loaded.get(s["resource_id"], ""):
            last_loaded[s["resource_id"]] = s["date"]

    # per recurs: fins quan cal el calendari (la finestra més tardana de les proves que el poden fer servir)
    needed_until: dict[str, int] = {}
    users: dict[str, set] = defaultdict(set)
    for t in tasks:
        for g in t.groups:
            for r in ctx.by_group.get(g, []):
                needed_until[r] = max(needed_until.get(r, 0), windows[t.key][1])
                users[r].add(t.pid)

    out = []
    for r, until_d in sorted(needed_until.items()):
        loaded, until = last_loaded.get(r), ctx.iso(until_d)
        if loaded and loaded >= until:
            continue
        info = ctx.resources[r]
        name = f"{info.get('name', r)} ({r})"
        have = f"només té la disponibilitat carregada fins {_al(loaded)}" if loaded else "no té cap franja carregada"
        out.append({
            "kind": "calendar_outdated",
            "title": f"Disponibilitat sense actualitzar: {info.get('name', r)}",
            "cause": f"{name} {have}; la planificació la necessita fins {_al(until)}.",
            "resource_ids": [r], "participant_ids": sorted(users[r]), "section": info.get("section"),
            "loaded_until": loaded, "needed_until": until,
        })
    return out


# ---------------------------------------------------------------------------------------------------- E09
def capacity(planner, tasks, windows, incident: dict | None = None) -> dict | None:
    ctx = planner.ctx
    occupied = defaultdict(list)  # (recurs, dia) -> [(a, b)] u dins del dia, amb marge
    for r, s, e in planner._occupied(ctx, set(planner.pids)):
        d = s // DAY
        occupied[(r, d)].append((s - d * DAY, e - d * DAY))

    worst = None
    for g in sorted({g for t in tasks for g in t.groups}):
        rs = ctx.by_group.get(g, [])
        gtasks = [t for t in tasks if g in t.groups]
        need = {t.key: t.dur + ctx.buffer for t in gtasks}
        shortest = min(need.values())

        # temps lliure aprofitable per dia: franges FREE menys cites que no es mouen, trossos on hi cap alguna prova
        cap = [0] * ctx.H
        for d in range(ctx.first_day, ctx.H):
            if d in ctx.closed:
                continue
            for r in rs:
                for a, b in ctx.free.get((r, d), []):
                    for x, y in _minus((a, b), occupied.get((r, d), [])):
                        if y - x >= shortest:
                            cap[d] += y - x
        pref = [0]
        for c in cap:
            pref.append(pref[-1] + c)

        lefts = sorted({windows[t.key][0] for t in gtasks})
        rights = sorted({windows[t.key][1] for t in gtasks})
        for L in lefts:
            for R in rights:
                if R < L:
                    continue
                inside = [t for t in gtasks if L <= windows[t.key][0] and windows[t.key][1] <= R]
                demand = sum(need[t.key] for t in inside)
                supply = pref[R + 1] - pref[L]
                if demand > supply and (worst is None or demand - supply > worst[0]):
                    worst = (demand - supply, g, L, R, inside, demand, supply)
    if worst is None:
        return None

    _, g, L, R, inside, demand, supply = worst
    group = planner.groups.get(g, g)
    count, name = defaultdict(int), {}
    for t in inside:
        count[t.act] += 1
        name[t.act] = planner.protos[t.pid].acts[t.act]["name"]
    what = ", ".join(f"{n} × {name[a]} ({a})" for a, n in sorted(count.items()))
    rules = sorted({r for t in inside if (r := planner.protos[t.pid].window_rule.get(t.visit))})
    studies = sorted({planner.protos[t.pid].study_id for t in inside})
    have = f"només hi ha {_hores(supply)} lliures" if supply else "no hi ha cap franja lliure"
    why = ""
    if incident and incident.get("type") in ("BLOCK_GROUP", "BLOCK_RESOURCE") and incident.get("date_from") and \
            (incident.get("target_id") == g or incident.get("target_id") in ctx.by_group.get(g, [])):
        a, b = incident["date_from"], incident.get("date_to") or incident["date_from"]
        why = f" Una incidència el bloqueja {_del(a)} {_al(b)}." if a != b else f" Una incidència el bloqueja {_el(a)}."
    return {
        "cause": f"No hi ha prou capacitat {_de(group)}: entre {_el(ctx.iso(L))} i {_el(ctx.iso(R))} cal "
                 f"programar {what} (unes {_hores(demand)} amb la preparació) i {have}.{why}",
        "blocking": {"resources": sorted(ctx.by_group.get(g, [])),
                     "rules": rules},
        "affected": sorted({t.pid for t in inside}),
        "suggestions": [f"Habilitar franges extraordinàries {_de(group)} entre {_el(ctx.iso(L))} i {_el(ctx.iso(R))}",
                        "Repartir els participants en més setmanes (ampliar el rang de D0)",
                        "Valorar un altre equip autoritzat"],
        "check": {"kind": "capacity", "group": g, "studies": studies, "from": ctx.iso(L), "to": ctx.iso(R),
                  "tasks": len(inside), "demand_min": demand * UNIT, "capacity_min": supply * UNIT},
    }


def _minus(seg: tuple[int, int], cuts: list[tuple[int, int]]) -> list[tuple[int, int]]:
    """Trossos de `seg` que no toca cap interval de `cuts`."""
    out = [seg]
    for c0, c1 in cuts:
        nxt = []
        for a, b in out:
            if c1 <= a or c0 >= b:
                nxt.append((a, b))
                continue
            if a < c0:
                nxt.append((a, c0))
            if c1 < b:
                nxt.append((c1, b))
        out = nxt
    return out
