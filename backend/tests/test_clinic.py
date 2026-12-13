"""Captura de dades de visita (repte 03): plantilles, registre, curs clínic, continuïtat i retorn a gestió."""
import pytest
from fastapi.testclient import TestClient

from backend.api import planning
from backend.db.seed import reset

COORD = {"X-Role": "coord"}
P001 = {"X-Role": "participant:P001"}
URL = "/participants/P001/visits/{v}/record?section={s}"


@pytest.fixture
def client(tmp_path, monkeypatch):
    db = tmp_path / "api.db"
    monkeypatch.setenv("ASSAIGHUB_DB", str(db))
    monkeypatch.setattr(planning, "SCENARIOS", tmp_path / "scenarios")
    reset(db)
    from backend.api.main import app
    with TestClient(app) as c:
        yield c


def done(values=None):
    return {"status": "done", "values": values or {}}


NEURO_S = {
    "A01": done({"versio_ci": "v2.0", "data_signatura": "2027-02-01", "signa": "El participant", "copia_lliurada": True}),
    "A02": done({"antecedents": "HTA controlada", "estat_general": "Bo", "exploracio": "Sense focalitat"}),
    "A08": done({"resultats_revisats": True, "elegible": "Pendent de resultats"}),
    "A10": done({"propera_informada": True}),
}


def test_template_comes_from_protocol_and_soa(client):
    v = client.get(URL.format(v="S", s="neurologia"), headers=COORD).json()
    t = v["template"]
    assert [s["activity_id"] for s in t["sections"]] == ["A01", "A02", "A08", "A10"]  # només les de Neurologia a S
    a02 = next(s for s in t["sections"] if s["activity_id"] == "A02")
    assert "antecedents" in [f["id"] for f in a02["fields"]]          # només a la selecció
    assert "revisio_ae" not in [f["id"] for f in a02["fields"]]        # AE i medicació a partir de B
    assert a02["blocks"] == [] and a02["script"]
    b = client.get(URL.format(v="B", s="neurologia"), headers=COORD).json()["template"]
    a02b = next(s for s in b["sections"] if s["activity_id"] == "A02")
    assert set(a02b["blocks"]) == {"adverse_events", "medications"} and "antecedents" not in [f["id"] for f in a02b["fields"]]
    inf = client.get(URL.format(v="S", s="infermeria"), headers=COORD).json()["template"]
    a03 = inf["sections"][0]
    assert next(f for f in a03["fields"] if f["id"] == "incidencia")["when"] == {"field": "extraccio_ok", "equals": False}
    assert client.get(URL.format(v="S", s="res"), headers=COORD).status_code == 400
    assert client.get(URL.format(v="S", s="neurologia"), headers=P001).status_code == 403


def test_required_and_conditional_fields_block_validation(client):
    r = client.post(URL.format(v="S", s="infermeria").replace("record?", "record/validate?"), headers=COORD,
                    json={"activities": {"A03": done({"ta_sis": 120, "ta_dia": 80, "fc": 70, "pes": 70, "extraccio_ok": False})}})
    assert r.status_code == 400
    missing = r.json()["error"]["details"]["missing"]
    assert any("Què ha passat amb l'extracció" in m for m in missing)   # condicional: extracció no completa
    assert not any("Hora d'extracció" in m for m in missing)            # i aquest ja no cal
    assert any("curs clínic" in m for m in missing)
    r = client.post(URL.format(v="S", s="infermeria").replace("record?", "record/validate?"), headers=COORD,
                    json={"activities": {"A03": done({"ta_sis": 400, "ta_dia": 80, "fc": 70, "pes": 70, "extraccio_ok": True,
                                                       "hora_extraccio": "08:10", "tubs": 4})}, "course": "x"})
    assert any("entre 60 i 250" in m for m in r.json()["error"]["details"]["missing"])


def test_draft_course_validate_and_return_to_management(client):
    url = URL.format(v="S", s="neurologia")
    assert client.put(url, headers=COORD, json={"activities": NEURO_S}).json()["record"]["status"] == "draft"
    course = client.post(url.replace("record?", "record/draft?"), headers=COORD, json={"activities": NEURO_S}).json()["course"]
    assert course.startswith("Selecció (S) · Neurologia · P001") and "exploració neurològica: Sense focalitat" in course
    r = client.post(url.replace("record?", "record/validate?"), headers=COORD,
                    json={"activities": NEURO_S, "course": course}).json()
    assert r["record"]["status"] == "validated"
    ap = r["effects"]["done_appointments"]
    assert ap and client.get(f"/participants/P001", headers=P001).json()["appointments"]  # la cita A01 queda feta
    assert all(a["status"] == "done" for a in r["appointments"].values())
    log = client.get("/changelog?participant=P001", headers=COORD).json()["items"]
    assert any(e["entity"]["type"] == "visit_record" for e in log)
    # validat: ja no es pot tocar; s'esmena amb motiu
    assert client.put(url, headers=COORD, json={"activities": NEURO_S}).status_code == 409
    re = client.post(url.replace("record?", "record/reopen?"), headers=COORD, json={"reason": "Error a l'exploració"}).json()
    assert re["record"]["status"] == "draft" and re["record"]["amendments"][0]["reason"] == "Error a l'exploració"


def test_not_done_activity_goes_to_coordination_to_reschedule(client):
    url = URL.format(v="S", s="imatge")
    t = client.get(url, headers=COORD).json()
    acts = {s["activity_id"]: {"status": "not_done", "reason": "equipment", "reason_text": "Bobina avariada"}
            for s in t["template"]["sections"]}
    r = client.post(url.replace("record?", "record/validate?"), headers=COORD,
                    json={"activities": acts, "course": "RM no realitzada per avaria."}).json()
    (req,) = [x for x in r["effects"]["replan_requests"] if x["appointment_id"] == r["appointments"]["A05"]["id"]]
    assert req["origin"] == "professional" and "Bobina avariada" in req["message"]
    pending = client.get("/requests?status=pending", headers=COORD).json()["items"]
    assert req["id"] in [x["id"] for x in pending]
    # no surt al xat del participant com si l'hagués demanat ell
    assert all(x["id"] != req["id"] for x in client.get("/participants/P001/messages", headers=P001).json()["items"])
    tasks = client.get("/participants/P001/clinical", headers=COORD).json()["tasks"]
    assert any(x["kind"] == "replan" for x in tasks)


def test_continuity_active_and_resolved_adverse_events(client):
    # S validada (Neurologia) i a B el professional registra un AE i una medicació
    s = URL.format(v="S", s="neurologia")
    client.post(s.replace("record?", "record/validate?"), headers=COORD, json={"activities": NEURO_S, "course": "S ok"})
    b = URL.format(v="B", s="neurologia")
    tb = client.get(b, headers=COORD).json()
    assert tb["continuity"]["previous"]["A02"]["estat_general"] == {"value": "Bo", "visit_id": "S"}
    acts = {x["activity_id"]: {"status": "done", "values": {}} for x in tb["template"]["sections"]}
    acts["A02"]["values"] = {"estat_general": "Estable", "exploracio": "Igual", "revisio_ae": True, "revisio_med": True}
    acts["A08"]["values"] = {"resultats_revisats": True, "elegible": "Sí"}
    acts["A10"]["values"] = {"propera_informada": True}
    aes = [{"term": "Cefalea", "onset": "2027-02-10", "severity": "Lleu", "relation": "Possible"},
           {"term": "Nàusees", "onset": "2027-02-11", "severity": "Lleu", "relation": "Poc probable"}]
    meds = [{"name": "Paracetamol", "dose": "1 g si cal"}]
    r = client.post(b.replace("record?", "record/validate?"), headers=COORD,
                    json={"activities": acts, "adverse_events": aes, "medications": meds, "course": "B ok"}).json()
    assert len(r["effects"]["new_adverse_events"]) == 2
    alerts = client.get("/alerts?status=open", headers=COORD).json()["items"]
    assert sum(a.get("kind") == "adverse_event" for a in alerts) == 2
    # A W4 els AE actius i la medicació ja hi són; se'n resol un
    w4 = URL.format(v="W4", s="neurologia")
    t4 = client.get(w4, headers=COORD).json()
    assert {a["term"] for a in t4["record"]["adverse_events"]} == {"Cefalea", "Nàusees"}
    assert [m["name"] for m in t4["record"]["medications"]] == ["Paracetamol"]
    ae = [{**a, "status": "resolved", "resolved_on": "2027-03-01", "touched": True} if a["term"] == "Nàusees" else a
          for a in t4["record"]["adverse_events"]]
    acts4 = {x["activity_id"]: {"status": "done", "values": {}} for x in t4["template"]["sections"]}
    acts4["A02"]["values"] = {"estat_general": "Estable", "exploracio": "Igual", "revisio_ae": True, "revisio_med": True}
    acts4["A08"]["values"] = {"resultats_revisats": True, "elegible": "Sí"}
    acts4["A10"]["values"] = {"propera_informada": True}
    draft = client.post(w4.replace("record?", "record/draft?"), headers=COORD,
                        json={"activities": acts4, "adverse_events": ae, "medications": t4["record"]["medications"]}).json()["course"]
    assert "Esdeveniments adversos actius: Cefalea" in draft and "Resolt: Nàusees" in draft
    client.post(w4.replace("record?", "record/validate?"), headers=COORD,
                json={"activities": acts4, "adverse_events": ae, "medications": t4["record"]["medications"], "course": draft})
    c = client.get("/participants/P001/clinical", headers=COORD).json()
    assert [a["term"] for a in c["adverse_events"]["active"]] == ["Cefalea"]       # el resolt no surt com a pendent
    assert [a["term"] for a in c["adverse_events"]["resolved"]] == ["Nàusees"]     # però es conserva a l'historial
    w8 = client.get(URL.format(v="W8", s="neurologia"), headers=COORD).json()
    assert [a["term"] for a in w8["record"]["adverse_events"]] == ["Cefalea"]


def test_new_study_gets_templates_by_test_type_and_its_own_instructions(client):
    """Un estudi nou, sense «servei» a les activitats: el professional surt dels recursos, la plantilla del tipus de
    prova (triada o deduïda) i el guió porta les instruccions i els camps propis que hi ha posat el protocol."""
    import copy, json
    from pathlib import Path
    memo = json.loads((Path(__file__).resolve().parents[2] / "protocols" / "ejemplos" / "memo-lite_v1.0.json").read_text())
    proto = copy.deepcopy(memo)
    for a in proto["activities"]:
        a["service"] = ""
    a0 = proto["activities"][0]
    a0.update(record_template="generic", instructions="Pregunta pel son de la darrera setmana.\nAnota-ho al resultat.",
              extra_fields=[{"label": "Hores de son", "type": "number", "required": True, "unit": "h"}])
    assert client.post("/studies", headers=COORD, json={"id": "MEMO-LITE", "name": "MEMO-LITE"}).status_code == 201
    client.post("/studies/MEMO-LITE/protocol/drafts", headers=COORD, json=proto).raise_for_status()
    assert client.post("/studies/MEMO-LITE/protocol/publish", headers=COORD, json={"version": "1.0"}).status_code == 200
    body = {"id": "M001", "d0_preferred": "2027-02-15", "d0_min": "2027-02-15", "d0_max": "2027-02-19",
            "max_active_min_day": 300, "availability": [{"weekday": w, "start": "08:00", "end": "15:00"} for w in range(1, 6)]}
    pid = client.post("/studies/MEMO-LITE/participants", headers=COORD, json=body).json()["id"]
    first = proto["visits"][0]["id"]
    visit_of = {s["activity"] for s in proto["soa"] if s["visit"] == first}
    assert a0["id"] in visit_of
    found = {}
    for sec in ("neurologia", "infermeria", "neuropsicologia", "imatge"):
        r = client.get(f"/participants/{pid}/visits/{first}/record?section={sec}", headers=COORD)
        if r.status_code == 200:
            found.update({s["activity_id"]: s for s in r.json()["template"]["sections"]})
    assert set(found) == visit_of                       # totes les activitats de la visita tenen professional
    s0 = found[a0["id"]]
    assert s0["template"] == "generic" and s0["script"][:2] == ["Pregunta pel son de la darrera setmana.", "Anota-ho al resultat."]
    assert [f["label"] for f in s0["fields"]][-1] == "Hores de son"
    assert any("no s'ha pogut fer" in t.lower() for t in s0["script"])
    assert len(client.get("/record-templates").json()["items"]) == 10
