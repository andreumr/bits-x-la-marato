"""Plantilles de registre derivades del protocol i del SoA.

Cada activitat del protocol té un catàleg de camps (per tipus de prova). La plantilla d'una visita per a un
professional és la unió de les activitats que el SoA posa en aquella visita i que fa el seu servei. Els camps poden
ser obligatoris i condicionals (segons la visita, els atributs del participant o un altre camp).

Aquí no hi ha cap regla clínica: només quins camps cal omplir i com es redacta l'esborrany del curs clínic.
"""
from __future__ import annotations

import re

from backend.engine import textos as T

# Servei de l'activitat (protocol) → secció del professional
SECTION = {"Neurologia": "neurologia", "Infermeria": "infermeria", "Neuropsicologia": "neuropsicologia",
           "Imatge": "imatge"}
SECTION_NAME = {v: k for k, v in SECTION.items()}

# Motius per indicar que una activitat no s'ha pogut fer correctament (equival a haver-la de tornar a programar)
NOT_DONE_REASONS = [
    {"id": "no_show", "label": "El participant no s'ha presentat"},
    {"id": "participant", "label": "El participant no l'ha pogut completar (malestar, temps…)"},
    {"id": "equipment", "label": "Avaria o problema de l'equip"},
    {"id": "sample", "label": "Mostra o adquisició no vàlida"},
    {"id": "other", "label": "Un altre motiu"},
]


def f(id, label, type="text", required=False, **kw) -> dict:
    return {"id": id, "label": label, "type": type, "required": required, **kw}


# Tipus de camp: number (unit, min, max) · text · textarea · bool · select (options) · date · time
# when: {"from_anchor": True} (a partir de la visita de l'àncora: la basal) · {"first_visit": True} · {"field": id, "equals": valor}
# Plantilles per tipus de prova. Cada activitat del protocol en tria una (record_template) o se li dedueix.
FIELDS: dict[str, list[dict]] = {
    "consentiment": [
        f("versio_ci", "Versió del full d'informació i consentiment", required=True, default="v2.0 (simulada)"),
        f("data_signatura", "Data de signatura", "date", required=True),
        f("signa", "Qui signa", "select", required=True, options=["El participant", "Representant legal"]),
        f("acompanyant", "Hi ha acompanyant present", "bool"),
        f("copia_lliurada", "S'ha lliurat una còpia signada", "bool", required=True),
        f("dubtes", "Dubtes plantejats i respostes", "textarea"),
    ],
    "visita_medica": [
        f("antecedents", "Antecedents rellevants", "textarea", required=True, when={"first_visit": True}),
        f("estat_general", "Estat general", "select", required=True, options=["Bo", "Estable", "Empitjorat"]),
        f("exploracio", "Exploració neurològica", "textarea", required=True,
          hint="Orientació, llenguatge, parells cranials, motor, sensibilitat, marxa."),
        f("canvis", "Canvis des de la darrera visita", "textarea", when={"from_anchor": True}),
        f("revisio_ae", "S'han revisat els esdeveniments adversos", "bool", required=True, when={"from_anchor": True}),
        f("revisio_med", "S'ha revisat la medicació concomitant", "bool", required=True, when={"from_anchor": True}),
    ],
    "constants_extraccio": [
        f("ta_sis", "TA sistòlica", "number", required=True, unit="mmHg", min=60, max=250),
        f("ta_dia", "TA diastòlica", "number", required=True, unit="mmHg", min=30, max=150),
        f("fc", "Freqüència cardíaca", "number", required=True, unit="bpm", min=30, max=200),
        f("temp", "Temperatura", "number", unit="°C", min=34, max=42),
        f("pes", "Pes", "number", required=True, unit="kg", min=30, max=200),
        f("extraccio_ok", "Extracció completa", "bool", required=True),
        f("hora_extraccio", "Hora d'extracció", "time", required=True, when={"field": "extraccio_ok", "equals": True}),
        f("tubs", "Tubs obtinguts", "number", required=True, min=0, max=20, when={"field": "extraccio_ok", "equals": True}),
        f("incidencia", "Què ha passat amb l'extracció", "textarea", required=True,
          when={"field": "extraccio_ok", "equals": False}),
    ],
    "neuropsicologia": [
        f("mmse", "MMSE", "number", required=True, min=0, max=30, unit="/30"),
        f("moca", "MoCA", "number", required=True, min=0, max=30, unit="/30"),
        f("fcsrt", "FCSRT (record lliure total)", "number", min=0, max=48, unit="/48"),
        f("cdr", "CDR global", "select", required=True, options=["0", "0.5", "1", "2", "3"]),
        f("condicions", "Condicions de l'avaluació", "select", required=True,
          options=["Adequades", "Amb interferències", "No vàlides"]),
        f("obs_np", "Observacions", "textarea", required=True, when={"field": "condicions", "equals": "No vàlides"}),
    ],
    "rm": [
        f("seq_completes", "Seqüències completes", "bool", required=True),
        f("seq_falten", "Seqüències que falten", "text", required=True, when={"field": "seq_completes", "equals": False}),
        f("contrast", "Amb contrast", "bool"),
        f("artefactes", "Artefactes", "select", required=True, options=["Cap", "Lleus", "Greus"]),
        f("incid_rm", "Incidències", "textarea"),
    ],
    "pet": [
        f("tracador", "Traçador", default="[18F]-amiloide (simulat)", required=True),
        f("activitat", "Activitat administrada", "number", required=True, unit="MBq", min=0, max=600),
        f("hora_inj", "Hora d'injecció", "time", required=True),
        f("adquisicio_ok", "Adquisició completa", "bool", required=True),
        f("incid_pet", "Incidències", "textarea", required=True, when={"field": "adquisicio_ok", "equals": False}),
    ],
    "elegibilitat": [
        f("resultats_revisats", "S'han revisat els resultats disponibles", "bool", required=True),
        f("elegible", "Continua sent elegible", "select", required=True, options=["Sí", "No", "Pendent de resultats"]),
        f("motiu_elegible", "Motiu", "textarea", required=True, when={"field": "elegible", "equals": "No"}),
    ],
    "administracio": [
        f("hora_ini", "Inici de l'administració", "time", required=True),
        f("hora_fi", "Fi de l'observació", "time", required=True),
        f("reaccio", "Hi ha hagut alguna reacció", "bool", required=True),
        f("reaccio_desc", "Descripció de la reacció", "textarea", required=True,
          when={"field": "reaccio", "equals": True},
          hint="Si cal, registra-la també com a esdeveniment advers a la visita neurològica."),
    ],
    "tancament": [
        f("resum", "Resum per al participant", "textarea"),
        f("propera_informada", "S'ha informat de la propera visita", "bool", required=True),
    ],
}
FIELDS["generic"] = [
    f("resultat", "Resultat", "textarea", required=True, hint="Què s'ha fet i què n'ha sortit."),
    f("incidencies", "Incidències", "textarea"),
]

TYPES = {  # tipus de prova → nom per triar-la a l'editor del protocol
    "consentiment": "Consentiment informat", "visita_medica": "Visita mèdica i revisió clínica",
    "constants_extraccio": "Constants i extracció", "neuropsicologia": "Avaluació neuropsicològica",
    "rm": "Ressonància magnètica", "pet": "PET", "elegibilitat": "Validació d'elegibilitat",
    "administracio": "Administració i observació", "tancament": "Tancament de visita",
    "generic": "Genèrica (resultat i incidències)",
}

# Blocs de continuïtat de cada tipus (AE i medicació a partir de la basal, nota del protocol de NEURO-RUTA)
CONTINUITY = {"visita_medica": {"adverse_events": {"from_anchor": True}, "medications": {"from_anchor": True}}}


def kind(a: dict) -> str:
    """Plantilla d'una activitat: la que tria el protocol o, si no en tria cap, la que es dedueix del nom i dels
    recursos (el protocol pot corregir-la sempre)."""
    if a.get("record_template") in FIELDS:
        return a["record_template"]
    n, g = (a.get("name") or "").lower(), set(a.get("resource_groups") or [])
    for pattern, k in ((r"consentiment|consentimiento", "consentiment"), (r"neuropsic", "neuropsicologia"),
                       (r"elegib", "elegibilitat"), (r"tancament|cierre", "tancament"),
                       (r"extracci|constants|anal[ií]tic|\bsang", "constants_extraccio"),
                       (r"administraci|infusi|\bdosi", "administracio"), (r"\bpet\b", "pet"),
                       (r"\brm\b|resson[aà]ncia|resonancia", "rm"), (r"visita|revisi[oó] cl[ií]nica", "visita_medica")):
        if re.search(pattern, n):
            return k
    for group, k in (("NPS", "neuropsicologia"), ("PET", "pet"), ("RM", "rm")):
        if group in g:
            return k
    return "generic"


def fields_of(a: dict) -> list[dict]:
    """Camps de la plantilla de l'activitat i els que hi afegeix el protocol (extra_fields)."""
    extra = [f(x.get("id") or f"extra_{i + 1}", x["label"], x.get("type") or "text", bool(x.get("required")),
               **({"options": x["options"]} if x.get("options") else {}), **({"unit": x["unit"]} if x.get("unit") else {}))
             for i, x in enumerate(a.get("extra_fields") or []) if (x.get("label") or "").strip()]
    return FIELDS[kind(a)] + extra


def catalog() -> list[dict]:
    """Plantilles disponibles, per triar-les a l'editor del protocol."""
    return [{"id": k, "label": TYPES[k], "fields": [{"label": x["label"], "required": x["required"],
                                                       "conditional": bool(x.get("when"))} for x in FIELDS[k]],
             "blocks": list(CONTINUITY.get(k, {}))} for k in TYPES]

AE_SEVERITY = ["Lleu", "Moderat", "Greu"]
AE_RELATION = ["No relacionat", "Poc probable", "Possible", "Probable"]

# Tipus de prova del qual es mostren les puntuacions anteriors (neuropsicologia)
SCORES = {"neuropsicologia": ["mmse", "moca", "fcsrt", "cdr"]}


def visit_index(protocol: dict, visit_id: str) -> int:
    ids = [v["id"] for v in protocol["visits"]]
    return ids.index(visit_id) if visit_id in ids else -1


def _from(protocol: dict, visit_id: str, start: str) -> bool:
    return visit_index(protocol, visit_id) >= visit_index(protocol, start) >= 0


def applies(cond: dict | None, protocol: dict, visit_id: str, values: dict | None = None) -> bool:
    """Si un camp o bloc toca en aquesta visita (i, per als condicionals, amb aquests valors)."""
    if not cond:
        return True
    if cond.get("from_anchor"):
        anchor = ((protocol.get("anchor") or {}).get("defined_by") or {}).get("visit") or protocol["visits"][0]["id"]
        if not _from(protocol, visit_id, anchor):
            return False
    if cond.get("first_visit") and visit_index(protocol, visit_id) != 0:
        return False
    if "field" in cond:
        return (values or {}).get(cond["field"]) == cond["equals"]
    return True


def _attr_ok(protocol: dict, activity_id: str, participant: dict) -> bool:
    """Regles de condició del protocol (p. ex. A07 només si accepta i és elegible)."""
    attrs = participant.get("attributes") or {}
    for r in protocol.get("rules", []):
        if r["type"] == "condition" and r.get("activity") == activity_id:
            keys = [k.strip() for k in r["expression"].split("&&")]
            if not all(attrs.get(k) for k in keys):
                return False
    return True


def section_of(a: dict, group_section: dict[str, str]) -> str | None:
    """Qui fa l'activitat: el servei del protocol o, si no n'hi ha, la secció dels seus recursos (equips primer)."""
    if SECTION.get(a.get("service")):
        return SECTION[a["service"]]
    return next((group_section[g] for g in a.get("resource_groups") or [] if group_section.get(g)), None)


def visit_activities(protocol: dict, visit_id: str, section: str | None, participant: dict,
                     group_section: dict[str, str] | None = None) -> list[dict]:
    """Activitats que el SoA posa en aquesta visita, del servei del professional (o totes), en l'ordre del protocol."""
    acts = {a["id"]: a for a in protocol["activities"]}
    order = [a["id"] for a in protocol["activities"]]
    ids = {s["activity"] for s in protocol["soa"] if s["visit"] == visit_id}
    out = []
    for aid in sorted(ids, key=order.index):
        a = acts[aid]
        if section and section_of(a, group_section or {}) != section:
            continue
        if not _attr_ok(protocol, aid, participant):
            continue
        out.append(a)
    return out


def build(protocol: dict, visit_id: str, section: str | None, participant: dict,
          group_section: dict[str, str] | None = None) -> dict:
    """Plantilla d'una visita per a un professional: una secció per activitat, amb els camps que toquen."""
    visit = next((v for v in protocol["visits"] if v["id"] == visit_id), {"id": visit_id, "name": visit_id})
    sections = []
    for a in visit_activities(protocol, visit_id, section, participant, group_section):
        k = kind(a)
        fields = [x for x in fields_of(a)
                  if not x.get("when") or "field" in x["when"] or applies(x["when"], protocol, visit_id)]
        blocks = [b for b, cond in CONTINUITY.get(k, {}).items() if applies(cond, protocol, visit_id)]
        sec = section_of(a, group_section or {})
        sections.append({"activity_id": a["id"], "name": a["name"], "template": k, "template_name": TYPES[k],
                         "service": a.get("service") or SECTION_NAME.get(sec, sec),
                         "duration_min": a.get("duration_min"), "note": a.get("note"),
                         "result_delay": a.get("result_delay"), "fields": fields, "blocks": blocks,
                         "script": script(a, visit_id, fields, blocks)})
    return {"study_id": protocol["study_id"], "protocol_version": protocol.get("version"),
            "visit_id": visit_id, "visit_name": visit.get("name", visit_id), "section": section,
            "section_name": SECTION_NAME.get(section, section), "sections": sections,
            "not_done_reasons": NOT_DONE_REASONS, "ae_severity": AE_SEVERITY, "ae_relation": AE_RELATION}


def script(a: dict, visit_id: str, fields: list[dict], blocks: list[str]) -> list[str]:
    """Guió breu per al professional: les instruccions del protocol i què cal registrar en aquesta activitat."""
    steps = [line.strip() for line in (a.get("instructions") or "").splitlines() if line.strip()]
    if a.get("note"):
        steps.append(a["note"].rstrip(".") + ".")
    req = [x["label"] for x in fields if x["required"] and not x.get("when")]
    if req:
        steps.append("Cal registrar: " + T.llista([r[0].lower() + r[1:] for r in req]) + ".")
    if "adverse_events" in blocks:
        steps.append("Revisa els esdeveniments adversos actius (resol-los o actualitza'ls) i registra'n de nous.")
    if "medications" in blocks:
        steps.append("Revisa la medicació concomitant: altes, canvis de dosi i suspensions.")
    if a.get("result_delay"):
        rd = a["result_delay"]
        steps.append(f"El resultat estarà disponible {rd['days']} {'dia' if rd['days'] == 1 else 'dies'} després, "
                     f"a les {rd['at']}: quedarà com a pendent.")
    steps.append("Si no s'ha pogut fer correctament, marca-ho amb el motiu: coordinació la tornarà a programar.")
    return steps


def missing(template: dict, protocol: dict, record: dict) -> list[str]:
    """Què falta per poder validar el registre (en català, per mostrar-ho tal qual)."""
    out = []
    acts = record.get("activities", {})
    for s in template["sections"]:
        st = acts.get(s["activity_id"], {})
        if st.get("status") not in ("done", "not_done"):
            out.append(f"{s['name']}: indica si s'ha fet o no.")
            continue
        if st["status"] == "not_done":
            if not st.get("reason"):
                out.append(f"{s['name']}: falta el motiu pel qual no s'ha pogut fer.")
            continue
        vals = st.get("values", {})
        for x in s["fields"]:
            if x["required"] and applies(x.get("when"), protocol, template["visit_id"], vals) \
                    and vals.get(x["id"]) in (None, ""):
                out.append(f"{s['name']}: falta «{x['label']}».")
            v = vals.get(x["id"])
            if x["type"] == "number" and v not in (None, ""):
                try:
                    n = float(v)
                except (TypeError, ValueError):
                    out.append(f"{s['name']}: «{x['label']}» ha de ser un número.")
                    continue
                if ("min" in x and n < x["min"]) or ("max" in x and n > x["max"]):
                    out.append(f"{s['name']}: «{x['label']}» ha d'estar entre {x['min']} i {x['max']}.")
    for ae in record.get("adverse_events", []):
        if not ae.get("term") or not ae.get("onset") or not ae.get("severity"):
            out.append("Esdeveniments adversos: cada un necessita descripció, data d'inici i gravetat.")
            break
        if ae.get("status") == "resolved" and not ae.get("resolved_on"):
            out.append(f"Esdeveniment advers «{ae['term']}»: falta la data de resolució.")
    for m in record.get("medications", []):
        if not m.get("name"):
            out.append("Medicació concomitant: cada línia necessita el nom del fàrmac.")
            break
    if not (record.get("course") or "").strip():
        out.append("Falta el curs clínic (pots generar-ne l'esborrany i revisar-lo).")
    return out


def _fmt(x: dict, v) -> str:
    if isinstance(v, bool) or x["type"] == "bool":
        return "sí" if v else "no"
    if x["type"] == "date" and v:
        return T.data(v)
    return f"{v} {x['unit']}".strip() if x.get("unit") and not str(x["unit"]).startswith("/") else \
        f"{v}{x.get('unit', '')}"


def draft_course(template: dict, protocol: dict, participant_id: str, record: dict, date: str | None,
                 pending: list[dict]) -> str:
    """Esborrany del curs clínic a partir dels camps: el professional el revisa, l'edita i el valida."""
    head = f"{template['visit_name']} ({template['visit_id']}) · {template['section_name']} · {participant_id}"
    lines = [head + (f" · {T.dia(date)}" if date else "") + "."]
    acts = record.get("activities", {})
    for s in template["sections"]:
        st = acts.get(s["activity_id"], {})
        if st.get("status") == "not_done":
            why = next((r["label"] for r in NOT_DONE_REASONS if r["id"] == st.get("reason")), st.get("reason") or "")
            extra = f" ({st['reason_text'].strip()})" if (st.get("reason_text") or "").strip() else ""
            lines.append(f"{s['name']}: no s'ha pogut fer correctament. {why}{extra}. Pendent de reprogramar.")
            continue
        if st.get("status") != "done":
            continue
        vals = st.get("values", {})
        parts = []
        for x in s["fields"]:
            v = vals.get(x["id"])
            if v in (None, "") or not applies(x.get("when"), protocol, template["visit_id"], vals):
                continue
            parts.append(f"{x['label'][0].lower() + x['label'][1:]}: {_fmt(x, v)}" if x["type"] != "textarea"
                         else f"{x['label'][0].lower() + x['label'][1:]}: {str(v).strip().rstrip('.')}")
        lines.append(f"{s['name']}: " + ("; ".join(parts) if parts else "realitzada") + ".")
    aes = record.get("adverse_events", [])
    active = [a for a in aes if a.get("status") != "resolved"]
    resolved_now = [a for a in aes if a.get("status") == "resolved" and a.get("resolved_on") and a.get("touched")]
    if any("adverse_events" in s["blocks"] for s in template["sections"]):
        if active:
            lines.append("Esdeveniments adversos actius: " + "; ".join(
                f"{a['term']} ({(a.get('severity') or '').lower()}, {(a.get('relation') or 'relació no indicada').lower()}"
                f", des {T.el_dia(a['onset']) if a.get('onset') else 'de data no indicada'})" for a in active) + ".")
        else:
            lines.append("Sense esdeveniments adversos actius.")
        for a in resolved_now:
            lines.append(f"Resolt: {a['term']} ({T.el_dia(a['resolved_on'])}).")
    meds = record.get("medications", [])
    if any("medications" in s["blocks"] for s in template["sections"]):
        cur = [m for m in meds if m.get("status") != "stopped"]
        lines.append("Medicació concomitant: " + ("; ".join(
            m["name"] + (f" {m['dose']}" if m.get("dose") else "") for m in cur) if cur else "cap") + ".")
        for m in meds:
            if m.get("status") == "stopped" and m.get("touched"):
                lines.append(f"Suspesa: {m['name']}.")
    for p in pending:
        lines.append(f"Pendent: {p['label']}, disponible {T.el_dia(p['ready_on'])} a les {p['ready_at']}.")
    return "\n".join(lines)
