"""Comprovacions en publicar un protocol (especificació, «Comprobaciones al publicar un protocolo»).

Funció pura: rep el protocol i els grups de recursos del catàleg i retorna la llista de comprovacions
amb la forma de POST /studies/{id}/protocol/validate (sense la ruta de prova, que fa el motor).
"""
from __future__ import annotations

import re

RULE_TYPES = {"window", "anchor", "order", "needs_result", "day_relation", "condition"}
WILDCARDS = {"*", "last"}
_IDENT = re.compile(r"[A-Za-z_][A-Za-z0-9_]*")
_KEYWORDS = {"and", "or", "not", "true", "false", "True", "False"}


def _check(level: str, code: str, text: str, refs: list[str]) -> dict:
    return {"level": level, "code": code, "text": text, "refs": refs}


def condition_attributes(expression: str) -> set[str]:
    """Atributs que fa servir una expressió com 'accepta_tau && elegible_tau'."""
    return {t for t in _IDENT.findall(expression or "") if t not in _KEYWORDS}


def _find_cycle(edges: dict[str, set[str]]) -> list[str] | None:
    WHITE, GREY, BLACK = 0, 1, 2
    color = {n: WHITE for n in edges}
    stack: list[str] = []

    def visit(n: str) -> list[str] | None:
        color[n] = GREY
        stack.append(n)
        for m in edges.get(n, ()):
            if color.get(m, WHITE) == GREY:
                return stack[stack.index(m):] + [m]
            if color.get(m, WHITE) == WHITE:
                color.setdefault(m, WHITE)
                found = visit(m)
                if found:
                    return found
        stack.pop()
        color[n] = BLACK
        return None

    for n in list(edges):
        if color[n] == WHITE:
            found = visit(n)
            if found:
                return found
    return None


def check_protocol(protocol: dict, resource_groups: list[dict]) -> list[dict]:
    """resource_groups: [{id, resources: [...]}, ...] (repo.resource_groups)."""
    checks: list[dict] = []
    visits = {v["id"]: v for v in protocol.get("visits", [])}
    activities = {a["id"]: a for a in protocol.get("activities", [])}
    groups = {g["id"]: g for g in resource_groups}
    attributes = {a["key"] for a in protocol.get("participant_attributes", [])}
    rules = protocol.get("rules", [])

    if not visits:
        checks.append(_check("error", "no_visits", "El protocol no té cap visita.", []))
    if not any(r.get("type") == "anchor" for r in rules):
        checks.append(_check("error", "no_anchor", "Cap regla defineix el dia 0 (àncora).", []))

    # l'activitat àncora cau al dia 0: la finestra de la seva visita ha d'incloure D0 (si no, cap participant hi cap)
    for r in rules:
        if r.get("type") != "anchor" or r.get("visit") not in visits:
            continue
        windows = [("la finestra de la visita", visits[r["visit"]].get("window"))] + [
            (f"la regla {w['id']}", [w.get("min"), w.get("max")]) for w in rules
            if w.get("type") == "window" and w.get("visit") == r["visit"]]
        for what, win in windows:
            if win and len(win) == 2 and None not in win and not win[0] <= 0 <= win[1]:
                checks.append(_check("error", "anchor_window",
                                     f"{r.get('activity')} de {r['visit']} defineix el D0, però {what} de {r['visit']} "
                                     f"(D0{win[0]:+d}..D0{win[1]:+d}) no inclou el dia 0: cap participant hi cabria.",
                                     [r["visit"], r.get("activity")]))
                break

    # ventanas de visitas consecutivas
    ordered = sorted(visits.values(), key=lambda v: v.get("order", 0))
    for prev, nxt in zip(ordered, ordered[1:]):
        if nxt["window"][1] < prev["window"][0]:
            checks.append(_check("error", "window_order",
                                 f"La finestra de {nxt['id']} acaba abans que comenci la de {prev['id']}.",
                                 [prev["id"], nxt["id"]]))
        elif nxt["window"][0] <= prev["window"][1]:
            checks.append(_check("warning", "window_overlap",
                                 f"Les finestres de {prev['id']} i {nxt['id']} se solapen.", [prev["id"], nxt["id"]]))
    for v in ordered:
        lo, hi = v["window"]
        if lo > hi:
            checks.append(_check("error", "window_empty", f"La finestra de {v['id']} és buida ({lo} > {hi}).", [v["id"]]))
        elif hi - lo < 5:
            checks.append(_check("warning", "tight_window",
                                 f"La finestra de {v['id']} (D0{lo:+d}..D0{hi:+d}) és de només {hi - lo + 1} dies.",
                                 [v["id"]]))

    # actividades y recursos
    soa = protocol.get("soa", [])
    for e in soa:
        if e["visit"] not in visits:
            checks.append(_check("error", "unknown_visit", f"El SoA fa servir la visita {e['visit']}, que no existeix.",
                                 [e["visit"]]))
        if e["activity"] not in activities:
            checks.append(_check("error", "unknown_activity",
                                 f"El SoA fa servir l'activitat {e['activity']}, que no existeix.", [e["activity"]]))
    used = {e["activity"] for e in soa if e.get("mode") in ("X", "O")}
    for aid in sorted(used & set(activities)):
        a = activities[aid]
        if not a.get("resource_groups"):
            checks.append(_check("error", "no_resource_groups", f"{aid} no té grups de recursos.", [aid]))
        for g in a.get("resource_groups", []):
            if g not in groups:
                checks.append(_check("error", "unknown_resource_group", f"{aid} fa servir el grup {g}, que no existeix.",
                                     [aid, g]))
            elif not groups[g].get("resources"):
                checks.append(_check("error", "empty_resource_group", f"El grup {g} d'{aid} no té cap recurs.", [aid, g]))
        if not a.get("duration_min"):
            checks.append(_check("error", "no_duration", f"{aid} no té durada.", [aid]))

    # opcionales y condiciones
    conditions = {r["activity"]: r.get("expression", "") for r in rules if r.get("type") == "condition"}
    for e in soa:
        if e.get("mode") == "O" and not (e.get("condition") or conditions.get(e["activity"])):
            checks.append(_check("error", "optional_without_condition",
                                 f"{e['activity']} és opcional (O) a {e['visit']} però no té condició.",
                                 [e["activity"], e["visit"]]))
    for aid, expr in {**conditions, **{e["activity"]: e["condition"] for e in soa if e.get("condition")}}.items():
        for attr in sorted(condition_attributes(expr) - attributes):
            checks.append(_check("error", "unknown_attribute",
                                 f"La condició de {aid} fa servir l'atribut «{attr}», que no existeix.", [aid, attr]))

    # reglas: tipo y referencias
    order_edges: dict[str, set[str]] = {}
    for r in rules:
        rid = r.get("id", "?")
        if r.get("type") not in RULE_TYPES:
            checks.append(_check("error", "unknown_rule_type", f"La regla {rid} té un tipus desconegut: {r.get('type')}.",
                                 [rid]))
            continue
        refs_act = [r.get(k) for k in ("activity", "before", "after", "a", "b") if r.get(k)] + list(r.get("requires", []))
        for x in refs_act:
            if x not in activities and x not in WILDCARDS:
                checks.append(_check("error", "unknown_activity", f"La regla {rid} fa servir l'activitat {x}, que no existeix.",
                                     [rid, x]))
        vs = r.get("visits")
        for x in ([r["visit"]] if r.get("visit") else []) + (vs if isinstance(vs, list) else []):
            if x not in visits:
                checks.append(_check("error", "unknown_visit", f"La regla {rid} fa servir la visita {x}, que no existeix.",
                                     [rid, x]))
        if r["type"] == "order" and r["before"] not in WILDCARDS and r["after"] not in WILDCARDS:
            order_edges.setdefault(r["before"], set()).add(r["after"])
            order_edges.setdefault(r["after"], set())

    cycle = _find_cycle(order_edges)
    if cycle:
        checks.append(_check("error", "order_cycle", "Cicle a les regles d'ordre: " + " → ".join(cycle) + ".", cycle))
    return checks
