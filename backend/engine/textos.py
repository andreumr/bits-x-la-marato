"""Textos en català per als missatges que llegeix la coordinació: dates, dies de la setmana i llistes.

Només formateja; no conté cap regla (així el validador i el motor el poden fer servir sense compartir lògica).
"""
from __future__ import annotations

from datetime import date

DIES = ["dl", "dt", "dc", "dj", "dv", "ds", "dg"]
DIES_LLARGS = ["dilluns", "dimarts", "dimecres", "dijous", "divendres", "dissabte", "diumenge"]
MESOS = ["gener", "febrer", "març", "abril", "maig", "juny", "juliol", "agost", "setembre", "octubre",
         "novembre", "desembre"]


def _de_mes(m: int) -> str:
    nom = MESOS[m - 1]
    return ("d'" if nom[0] in "aeiou" else "de ") + nom


def data(iso: str) -> str:
    """«3 de maig», «12 d'abril»."""
    d = date.fromisoformat(iso)
    return f"{d.day} {_de_mes(d.month)}"


def dia(iso: str) -> str:
    """«dl 3 de maig»."""
    d = date.fromisoformat(iso)
    return f"{DIES[d.isoweekday() - 1]} {data(iso)}"


def el_dia(iso: str) -> str:
    """«el 3 de maig», «l'1 de maig», «l'11 de maig»."""
    return ("l'" if date.fromisoformat(iso).day in (1, 11) else "el ") + data(iso)


def periode(lo: str, hi: str) -> str:
    """«entre el 2 i el 10 de maig», «entre el 28 d'abril i el 6 de maig»."""
    a, b = date.fromisoformat(lo), date.fromisoformat(hi)
    if a.month == b.month and a.year == b.year:
        primer = ("l'" if a.day in (1, 11) else "el ") + str(a.day)
        return f"entre {primer} i {el_dia(hi)}"
    return f"entre {el_dia(lo)} i {el_dia(hi)}"


def llista(items) -> str:
    """«a», «a i b», «a, b i c»."""
    items = [str(x) for x in items]
    if len(items) <= 1:
        return "".join(items)
    return ", ".join(items[:-1]) + " i " + items[-1]


def dies_setmana(weekdays) -> str:
    """{1, 3, 5} -> «dilluns, dimecres i divendres»."""
    return llista(DIES_LLARGS[w - 1] for w in sorted(set(weekdays)))


def dies_concrets(isos) -> str:
    """Dates concretes agrupades: «dt 4 i dj 6 de maig»."""
    isos = sorted(set(isos))
    if not isos:
        return ""
    parts, mes = [], None
    for i, iso in enumerate(isos):
        d = date.fromisoformat(iso)
        last_of_month = i == len(isos) - 1 or date.fromisoformat(isos[i + 1]).month != d.month
        parts.append(f"{DIES[d.isoweekday() - 1]} {d.day}" + (f" {_de_mes(d.month)}" if last_of_month else ""))
    return llista(parts)
