# AssaigHub

Plataforma per gestionar assaigs clínics i planificar les visites de tots els participants alhora, respectant cada regla del protocol.

Repte **Plan Better, Research Better** (Unitat de Memòria, Hospital de Sant Pau) · BitsxLaMarató 2026.
Totes les dades són sintètiques (protocol fictici NEURO-RUTA 02 v2.1).

## Idea

- **El protocol és un input, no codi.** Un estudi nou es dona d'alta amb un assistent i es guarda com a JSON.
- **Vàlid primer, òptim després.** Les regles dures no es relaxen mai.
- **Equitat.** Tots els participants es planifiquen junts (OR-Tools CP-SAT).
- **Validació humana.** El sistema proposa; coordinació valida abans de canviar cap agenda.
- **Si no hi ha solució, s'explica la causa.**

## Estructura

```
backend/
  api/                     API FastAPI (main.py + un fitxer per grup de rutes a routers/)
  db/                      SQLite sense ORM: schema.sql, seed.py, repo.py (consultes), state.py (estat per al motor)
  engine/                  solver.py (CP-SAT) i validator.py (independent del solver)
  importer/import_csv.py   CSV -> JSON (catàleg, protocol, participants, operacions)
  importer/make_mocks.py   JSON d'exemple per al frontend (dades inventades, "_mock": true)
  tests/                   tests del backend
protocols/                 un JSON per protocol i versió
data/csv/                  CSV originals de NEURO-RUTA 02
data/generated/            JSON generats per l'importador
data/scenarios/            resultats precalculats dels escenaris de la demo (pla B)
frontend/                  aplicació Vite + React
  public/mock/             JSON d'exemple amb la mateixa forma que la API
  src/i18n/ca.json         textos de la interfície en català
docs/                      especificació, enunciat i protocol
```

## Posada en marxa

```bash
make setup        # .venv amb les dependències Python + npm install del frontend
make dev          # API a :8000 i web a :5173
```

Altres ordres: `make import`, `make mocks`, `make db` (crea `data/assaighub.db`), `make reset-demo` (abans de presentar), `make test`.

Per a la demo: `make precalc` (uns 3 minuts, una vegada) i després `make demo`: la API fa servir els resultats precalculats de `data/scenarios/` i respon a l'instant. `make help` les llista totes.

El frontend llegeix `public/mock/` mentre `USE_MOCK = true` a `frontend/src/api.js`; després crida la API a `/api/...` (Vite la redirigeix al port 8000).

## Model de dades (resum)

| Capa | Fitxer | Contingut |
| --- | --- | --- |
| 1 · Catàleg (compartit) | `data/generated/catalog.json` | grups, recursos, franges FREE/BUSY/RESERVED, tancaments, trasllats |
| 2 · Protocol (per estudi i versió) | `protocols/neuro-ruta-02_v2.1.json` | visites, activitats, SoA, regles |
| 3 · Participants | `data/generated/participants.json` | D0, disponibilitat, atributs |
| 4 · Operació | `data/generated/operations.json` | cites, incidències, historial |

### Vocabulari de regles del protocol

| Tipus | Exemple |
| --- | --- |
| `window` | S entre D0-28 i D0-1 |
| `anchor` | A09 de B defineix D0 |
| `order` | A03 abans d'A02 a la mateixa visita |
| `needs_result` | A08 de S només amb els informes d'A03, A05 i A06 |
| `day_relation` | PET amiloide i PET tau en dies diferents |
| `condition` | A07 només si accepta_tau i elegible_tau |

Les regles globals (sense solapaments, franges lliures, marge de 10 min, trasllats, ordre de visites, reprogramació) les aplica el motor per a qualsevol estudi.

## Afegir un protocol nou

Crear `protocols/<estudi>_v<versio>.json` amb la mateixa forma que `neuro-ruta-02_v2.1.json`. El motor no s'ha de tocar.

## Limitacions

Dades sintètiques, sense login real, notificacions simulades, sense integració amb SAP ni REDCap.
