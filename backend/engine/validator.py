"""Validador independent: comprova una agenda regla a regla.

No comparteix codi amb el solver, perquè serveixi de comprovació real. Funció pura.

    validate(state) -> [violation, ...]        llista buida = agenda vàlida

state: el de backend.db.state.load_state() (o una còpia amb una incidència aplicada).
Comprova les cites no cancel·lades, provisionals (seguiments) incloses. Una cita provisional només queda fora de
les comprovacions de recurs (franja i solapament) en els recursos que encara no tenen calendari carregat per a
aquell dia (data posterior a la seva última franja): no es pot saber si hi haurà lloc.

Cada infracció:
    {"rule": "R07" | id de la regla del protocol, "code": "resource_overlap", "participant_id": "P001",
     "visit_id": "S", "activity_id": "A05", "appointment_id": "AP002", "related": ["AP017"], "text": "..."}

Regles globals (especificació, Nivell 1) i codis:
    R07  resource_unavailable, resource_overlap, resources       recursos, franges FREE, marge de 10 min
    R08  participant_overlap, transfer_rest                      solapament i traslat/descans (el màxim)
    R09  closure, participant_unavailable                        tancaments i disponibilitat
    R11  missing_activity, duplicate_activity                    obligatòries d'una visita començada
    R12  visit_order                                             una visita no comença fins que acaba l'anterior
    ACT  duration, not_in_soa, unknown_activity, unknown_visit, max_active_minutes
Regles del protocol (Nivell 3), amb l'id de la regla: window, anchor_range, anchor_mismatch,
    order, needs_result, day_relation, condition.

Extensió per a la incidència RESULT_DELAY (E04): state["result_delay_extra"] =
    [{"participant_id": "P001", "activity_id": "A05", "visit_id": "S", "days": 3}] suma dies a l'informe
    (sense visit_id, a totes les visites).
"""
from __future__ import annotations

import re
from collections import defaultdict
from datetime import date, datetime, timedelta

from . import textos as T

ACTIVE = ("proposed", "confirmed", "done")


# ============================================================================ utilitats
def _m(hhmm: str) -> int:
    return int(hhmm[:2]) * 60 + int(hhmm[3:5])


def _dt(day: str, hhmm: str) -> datetime:
    return datetime.fromisoformat(f"{day}T{hhmm}")


def _start(a: dict) -> datetime:
    return _dt(a["date"], a["start"])


def _end(a: dict) -> datetime:
    return _dt(a["date"], a["end"])


def _v(rule: str, code: str, a: dict | None, text: str, related: list[str] | None = None, **extra) -> dict:
    out = {"rule": rule, "code": code, "participant_id": a and a["participant_id"],
           "visit_id": a and a["visit_id"], "activity_id": a and a["activity_id"],
           "appointment_id": a and a["id"], "related": sorted(related or []), "text": text}
    out.update(extra)
    return out


def _label(a: dict) -> str:
    return f"{a['activity_id']} ({a['visit_id']}, {a['date']} {a['start']})"


def _labeller(state: dict):
    """Etiquetes llegibles: «Visita neurològica i revisió clínica de P007 (W8, dl 3 de maig a les 08:35)»."""
    study = {p["id"]: p["study_id"] for p in state["participants"]}
    names = {(sid, a["id"]): a["name"] for sid, pr in state["protocols"].items() for a in pr.get("activities", [])}

    def act(a: dict) -> str:
        return names.get((study.get(a["participant_id"]), a["activity_id"]), a["activity_id"])

    def label(a: dict) -> str:
        return f"{act(a)} de {a['participant_id']} ({a['visit_id']}, {T.dia(a['date'])} a les {a['start']})"
    return label, act


# ============================================================================ condicions
_TOKEN = re.compile(r"\s*(&&|\|\||!|\(|\)|[A-Za-z_][A-Za-z0-9_]*)")


def eval_condition(expression: str, attributes: dict) -> bool:
    """Avalua expressions com 'accepta_tau && elegible_tau', amb &&, ||, ! i parèntesis. Sense eval()."""
    tokens, pos, expr = [], 0, (expression or "").strip()
    while pos < len(expr):
        m = _TOKEN.match(expr, pos)
        if not m:
            raise ValueError(f"Expressió no vàlida: {expression}")
        tokens.append(m.group(1))
        pos = m.end()
    if not tokens:
        return True
    i = 0

    def peek():
        return tokens[i] if i < len(tokens) else None

    def take():
        nonlocal i
        i += 1
        return tokens[i - 1]

    def p_or():
        v = p_and()
        while peek() == "||":
            take()
            v = p_and() or v
        return v

    def p_and():
        v = p_not()
        while peek() == "&&":
            take()
            v = p_not() and v
        return v

    def p_not():
        if peek() == "!":
            take()
            return not p_not()
        if peek() == "(":
            take()
            v = p_or()
            if take() != ")":
                raise ValueError(f"Falta «)»: {expression}")
            return v
        t = take()
        if t in ("true", "false"):
            return t == "true"
        return bool(attributes.get(t, False))

    result = p_or()
    if i != len(tokens):
        raise ValueError(f"Expressió no vàlida: {expression}")
    return result


# ============================================================================ validador
def validate(state: dict) -> list[dict]:
    cat = state["catalog"]
    buffer = cat.get("post_buffer_min", 10)
    transfer = cat.get("building_transfer_min", {})
    resources = {r["id"]: r for r in cat["resources"]}
    closures = {c["date"]: c["reason"] for c in cat.get("closures", [])}
    free = defaultdict(list)  # (resource, date) -> [(start, end)] en minuts
    loaded: dict[str, str] = {}  # recurs -> última data amb franges carregades
    for s in cat["calendar_slots"]:
        if s["status"] == "FREE":
            free[(s["resource_id"], s["date"])].append((_m(s["start"]), _m(s["end"])))
        loaded[s["resource_id"]] = max(loaded.get(s["resource_id"], ""), s["date"])

    def checked(a: dict, r: str) -> bool:
        """Es comprova la franja i el solapament d'aquest recurs per a aquesta cita?"""
        return not a.get("provisional") or a["date"] <= loaded.get(r, "")
    participants = {p["id"]: p for p in state["participants"]}
    L, act_name = _labeller(state)
    rname = lambda r: resources.get(r, {}).get("name", r)  # noqa: E731
    extra_delay = {(x["participant_id"], x["activity_id"], x.get("visit_id")): x["days"]
                   for x in state.get("result_delay_extra", [])}

    appts = [a for a in state["appointments"] if a["status"] in ACTIVE]
    out: list[dict] = []

    # ------------------------------------------------------------------ per cita
    by_participant = defaultdict(list)
    for a in appts:
        by_participant[a["participant_id"]].append(a)

    for pid, mine in by_participant.items():
        p = participants.get(pid)
        if not p:
            out += [_v("ACT", "unknown_participant", a, f"La cita {a['id']} és d'un participant que no existeix ({pid}).") for a in mine]
            continue
        protocol = state["protocols"].get(p["study_id"])
        if not protocol:
            continue
        out += _check_participant(p, protocol, mine, resources, closures, free, buffer, transfer, extra_delay,
                                  checked, L, rname)

    # ------------------------------------------------------------------ recursos compartits (R07)
    by_resource = defaultdict(list)
    for a in appts:
        for r in a["resource_ids"]:
            if checked(a, r):
                by_resource[(r, a["date"])].append(a)
    for (rid, day), items in by_resource.items():
        items.sort(key=lambda x: x["start"])
        for i, a in enumerate(items):
            for b in items[i + 1:]:
                if _m(b["start"]) >= _m(a["end"]) + buffer:
                    break
                out.append(_v("R07", "resource_overlap", b,
                              f"{rname(rid)} estaria reservat dues vegades alhora: per a {L(a)} i per a {L(b)}. "
                              f"Entre una cita i la següent cal deixar-hi {buffer} min de preparació.",
                              [a["id"]], resource_id=rid))
    return out


def _check_participant(p, protocol, mine, resources, closures, free, buffer, transfer, extra_delay,
                       checked, L, rname) -> list[dict]:
    out: list[dict] = []
    pid = p["id"]
    activities = {x["id"]: x for x in protocol["activities"]}
    visits = {v["id"]: v for v in protocol["visits"]}
    visit_order = [v["id"] for v in sorted(protocol["visits"], key=lambda v: v.get("order", 0))]
    soa = {(e["visit"], e["activity"]): e for e in protocol["soa"] if e.get("mode") in ("X", "O")}
    rules = protocol.get("rules", [])
    conditions = {r["activity"]: r for r in rules if r["type"] == "condition"}
    attrs = p.get("attributes", {})
    avail = defaultdict(list)
    for x in p.get("availability", []):
        avail[x["weekday"]].append((_m(x["start"]), _m(x["end"])))

    def required(visit_id: str, act_id: str) -> tuple[bool, str | None]:
        """(cal fer-la?, id de la regla de condició que la descarta)."""
        e = soa.get((visit_id, act_id))
        if not e:
            return False, None
        expr = e.get("condition") or (conditions[act_id]["expression"] if act_id in conditions else None)
        if e["mode"] == "O" or act_id in conditions:
            ok = eval_condition(expr or "", attrs) if expr else e["mode"] == "X"
            return ok, (conditions[act_id]["id"] if act_id in conditions else "SOA")
        return True, None

    by_visit = defaultdict(list)
    by_day = defaultdict(list)
    for a in mine:
        by_visit[a["visit_id"]].append(a)
        by_day[a["date"]].append(a)

    # ------------------------------------------------------------------ fitxa de cada cita
    for a in mine:
        act = activities.get(a["activity_id"])
        if a["visit_id"] not in visits:
            out.append(_v("ACT", "unknown_visit", a, f"{L(a)}: la visita {a['visit_id']} no existeix al protocol de l'estudi."))
            continue
        if not act:
            out.append(_v("ACT", "unknown_activity", a, f"{L(a)}: aquesta prova no existeix al protocol de l'estudi."))
            continue
        if (a["visit_id"], a["activity_id"]) not in soa:
            out.append(_v("ACT", "not_in_soa", a, f"{L(a)}: segons el protocol, aquesta prova no es fa a la visita {a['visit_id']}."))
        else:
            ok, rule = required(a["visit_id"], a["activity_id"])
            if not ok and rule:
                out.append(_v(rule, "condition", a, f"{L(a)}: {pid} no compleix la condició del protocol per fer aquesta prova."))
        if _m(a["end"]) - _m(a["start"]) != act["duration_min"]:
            out.append(_v("ACT", "duration", a, f"{L(a)}: dura {_m(a['end']) - _m(a['start'])} min, però el protocol diu que n'ha de durar "
                                                f"{act['duration_min']}."))
        groups = [resources[r]["group_id"] if r in resources else None for r in a["resource_ids"]]
        if sorted(g for g in groups if g) != sorted(act["resource_groups"]) or None in groups:
            out.append(_v("R07", "resources", a, f"{L(a)}: té assignats {T.llista(rname(r) for r in a['resource_ids']) or 'cap recurs'}, "
                                                 f"però el protocol demana un recurs de cada un d'aquests grups: "
                                                 f"{T.llista(act['resource_groups'])}."))
        if a["date"] in closures:
            out.append(_v("R09", "closure", a, f"{L(a)}: aquell dia l'hospital està tancat ({closures[a['date']]})."))
        wd = date.fromisoformat(a["date"]).isoweekday()
        if not any(s <= _m(a["start"]) and _m(a["end"]) <= e for s, e in avail.get(wd, [])):
            out.append(_v("R09", "participant_unavailable", a, f"{L(a)}: {pid} no pot venir aquell dia o a aquella hora (és fora de la seva disponibilitat)."))
        for r in a["resource_ids"]:
            if checked(a, r):
                end = _m(a["end"]) + buffer
                if not any(s <= _m(a["start"]) and end <= e for s, e in free.get((r, a["date"]), [])):
                    out.append(_v("R07", "resource_unavailable", a,
                                  f"{L(a)}: {rname(r)} no està disponible de {a['start']} a {a['end']} (més {buffer} min "
                                  f"de preparació): aquell dia no treballa a aquesta hora o la té bloquejada.", resource_id=r))

    # ------------------------------------------------------------------ dia a dia (R08, límit de minuts)
    building = {a["id"]: resources.get(a["resource_ids"][-1], {}).get("building") if a["resource_ids"] else None
                for a in mine}
    for day, items in by_day.items():
        items.sort(key=lambda x: (x["start"], x["end"]))
        for prev, nxt in zip(items, items[1:]):
            if _m(nxt["start"]) < _m(prev["end"]):
                out.append(_v("R08", "participant_overlap", nxt, f"{pid} tindria dues proves alhora: {L(prev)} i {L(nxt)}.", [prev["id"]]))
                continue
            rest = activities.get(prev["activity_id"], {}).get("rest_after_min", 0) or 0
            b0, b1 = building[prev["id"]], building[nxt["id"]]
            move = transfer.get(f"{b0}-{b1}", 0) if b0 and b1 else 0
            need = max(rest, move)
            if _m(nxt["start"]) - _m(prev["end"]) < need:
                why = "de descans" if rest >= move else f"per al trasllat de l'edifici {b0} al {b1} ({b0}→{b1})"
                out.append(_v("R08", "transfer_rest", nxt, f"{pid} no té prou temps entre {L(prev)} i {L(nxt)}: "
                                                           f"calen {need} min {why}.",
                              [prev["id"]]))
        limit = p.get("max_active_min_day")
        total = sum(_m(a["end"]) - _m(a["start"]) for a in items)
        if limit and total > limit:
            out.append(_v("ACT", "max_active_minutes", items[0], f"{pid} tindria {total} min de proves {T.el_dia(day)}, "
                                                               f"i el seu màxim és {limit} min al dia.", [a["id"] for a in items[1:]]))

    # ------------------------------------------------------------------ visites: completes i en ordre (R11, R12)
    for vid, items in by_visit.items():
        if vid not in visits:
            continue
        seen = defaultdict(list)
        for a in items:
            seen[a["activity_id"]].append(a)
        for act_id, dup in seen.items():
            if len(dup) > 1:
                out.append(_v("R11", "duplicate_activity", dup[1], f"{activities.get(act_id, {}).get('name', act_id)} de {pid} està programada {len(dup)} vegades a la visita {vid}.",
                              [x["id"] for x in dup if x is not dup[1]]))
        for (v2, act_id) in soa:
            if v2 == vid and act_id not in seen and required(vid, act_id)[0]:
                out.append(_v("R11", "missing_activity", None, f"A la visita {vid} de {pid} hi falta {activities.get(act_id, {}).get('name', act_id)}, "
                                                            f"que és obligatòria.",
                              participant_id=pid, visit_id=vid, activity_id=act_id))
    started = [v for v in visit_order if by_visit.get(v)]
    for v0, v1 in zip(started, started[1:]):
        last = max(by_visit[v0], key=_end)
        first = min(by_visit[v1], key=_start)
        if _start(first) < _end(last):
            out.append(_v("R12", "visit_order", first, f"La visita {v1} de {pid} comença ({L(first)}) abans que acabi la {v0} ({L(last)}).",
                          [last["id"]]))

    # ------------------------------------------------------------------ D0 i finestres (R02)
    anchor = next((r for r in rules if r["type"] == "anchor"), None)
    d0 = None
    if anchor:
        a9 = [a for a in by_visit.get(anchor["visit"], []) if a["activity_id"] == anchor["activity"]]
        if a9:
            d0 = a9[0]["date"]
            if p.get("d0_min") and not (p["d0_min"] <= d0 <= p["d0_max"]):
                out.append(_v(anchor["id"], "anchor_range", a9[0], f"El D0 de {pid} seria {T.el_dia(d0)}, fora del seu "
                                                                    f"rang ({T.data(p['d0_min'])} – {T.data(p['d0_max'])})."))
            if p.get("d0") and p["d0"] != d0:
                out.append(_v(anchor["id"], "anchor_mismatch", a9[0], f"{L(a9[0])} ha de caure el dia del D0 ja fixat ({T.dia(p['d0'])})."))
    d0 = d0 or p.get("d0")
    for r in rules:
        if r["type"] != "window":
            continue
        for a in by_visit.get(r["visit"], []):
            day = date.fromisoformat(a["date"])
            if d0:
                lo = date.fromisoformat(d0) + timedelta(days=r["min"])
                hi = date.fromisoformat(d0) + timedelta(days=r["max"])
            elif p.get("d0_min") and p.get("d0_max"):  # sense D0: ha de cabre per a algun D0 del rang
                lo = date.fromisoformat(p["d0_min"]) + timedelta(days=r["min"])
                hi = date.fromisoformat(p["d0_max"]) + timedelta(days=r["max"])
            else:
                continue
            if not lo <= day <= hi:
                out.append(_v(r["id"], "window", a, f"{L(a)} cau fora dels dies permesos per a la visita {r['visit']} ({T.data(lo.isoformat())} – {T.data(hi.isoformat())})."))

    # ------------------------------------------------------------------ ordre, resultats, dies (Nivell 3)
    for r in rules:
        scope = r.get("visits", "*")
        vids = list(by_visit) if scope == "*" else [v for v in scope if v in by_visit]
        if r["type"] == "order":
            for vid in vids:
                items = by_visit[vid]
                before = [a for a in items if r["before"] == "*" and a["activity_id"] != r["after"]
                          or a["activity_id"] == r["before"]]
                after = [a for a in items if r["after"] == "*" and a["activity_id"] != r["before"]
                         or a["activity_id"] == r["after"]]
                for b in before:
                    for a in after:
                        if a is not b and _start(a) < _end(b):
                            out.append(_v(r["id"], "order", a, f"{L(a)} ha d'anar després de {L(b)}, segons el protocol.", [b["id"]]))
        elif r["type"] == "needs_result":
            for vid in vids:
                for a in [x for x in by_visit[vid] if x["activity_id"] == r["activity"]]:
                    for req in r["requires"]:
                        src = [x for x in by_visit[vid] if x["activity_id"] == req]
                        delay = activities.get(req, {}).get("result_delay")
                        if not src or not delay:
                            if not src:
                                out.append(_v(r["id"], "needs_result", a, f"{L(a)} necessita el resultat de "
                                                                          f"{activities.get(req, {}).get('name', req)}, que no està programada a la visita {vid}."))
                            continue
                        days = delay["days"] + extra_delay.get((p["id"], req, vid), extra_delay.get((p["id"], req, None), 0))
                        ready = _dt((date.fromisoformat(src[0]["date"]) + timedelta(days=days)).isoformat(), delay["at"])
                        if _start(a) < ready:
                            out.append(_v(r["id"], "needs_result", a, f"{L(a)} necessita el resultat de "
                                                                      f"{activities.get(req, {}).get('name', req)}, que no estarà llest fins "
                                                                      f"{T.el_dia(ready.date().isoformat())} a les {ready:%H:%M} ({ready:%Y-%m-%d %H:%M}).",
                                          [src[0]["id"]]))
        elif r["type"] == "day_relation":
            for vid in vids:
                xs = [x for x in by_visit[vid] if x["activity_id"] == r["a"]]
                ys = [y for y in by_visit[vid] if y["activity_id"] == r["b"]]
                for x in xs:
                    for y in ys:
                        same = x["date"] == y["date"]
                        if same != (r["relation"] == "same_day"):
                            want = "el mateix dia" if r["relation"] == "same_day" else "en dies diferents"
                            out.append(_v(r["id"], "day_relation", y, f"{L(x)} i {L(y)} han de ser {want}, segons el protocol.",
                                          [x["id"]]))
    return out


def violation_key(v: dict) -> tuple:
    """Identitat d'una infracció, per comparar l'agenda abans i després d'una proposta."""
    return (v["rule"], v["code"], v["participant_id"], v["visit_id"], v["activity_id"], v["appointment_id"],
            tuple(v["related"]))
