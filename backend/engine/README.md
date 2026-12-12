# Motor

- `solver.py`: planificació conjunta amb CP-SAT (pendent).
- `validator.py`: comprova una agenda regla a regla, independent del solver (pendent).

Entrada: el dict de `backend.db.state.load_state(conn)` (mateixa forma que `data/generated/*.json`; el calendari només té FREE/BUSY i les reserves surten de `appointments`). El motor no toca la base de dades.
Sortida: una proposta amb la forma de `frontend/public/mock/proposal_E01.json`.
Els resultats precalculats dels escenaris de la demo es guarden a `data/scenarios/`.
