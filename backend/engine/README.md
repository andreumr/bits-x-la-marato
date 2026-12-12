# Motor

| Fitxer | Què fa | Estat |
| --- | --- | --- |
| `solver.py` | `propose(state, reason, ...)`: planificació conjunta amb CP-SAT, 3 perfils, causa si no hi ha solució | pendent |
| `validator.py` | `validate(state)`: infraccions regla a regla, independent del solver | pendent |
| `protocol_checks.py` | `check_protocol(protocol, resource_groups)`: comprovacions en publicar un protocol | fet |

**Entrada:** el dict de `backend.db.state.load_state(conn)` (mateixa forma que `data/generated/*.json`; el calendari només té FREE/BUSY i les reserves surten de `appointments`). El motor no toca la base de dades: la API li passa una còpia, amb la incidència o el canvi de franges ja indicats.

**Sortida de `propose`:** `{feasible, alternatives, infeasibility}` amb la forma de `docs/contracte-api.md` (secció 3, Proposal). En els `diff` de tipus `create` cal `visit_id`; `appointment_id` el posa el backend en validar.

**Com ho fa servir la API** (`backend/api/planning.py`):
1. crida `solver.propose`; si encara llança `NotImplementedError`, fa servir `data/scenarios/<clau>.json` (pla B); si no n'hi ha, respon `501 engine_unavailable`;
2. abans d'aplicar una proposta validada, crida `validator.validate` amb l'estat resultant; si hi ha infraccions, respon `409 proposal_invalid`.

Claus dels precalculats: `base` (planificació inicial), `E01`…`E06` (incidències), `request_<appointment_id>` (sol·licituds), `slots_<recurs>_<data>` (canvis de franges).
