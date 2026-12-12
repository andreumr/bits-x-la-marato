# Motor

- `solver.py`: planificació conjunta amb CP-SAT (pendent).
- `validator.py`: comprova una agenda regla a regla, independent del solver (pendent).

Entrada: `data/generated/catalog.json`, el JSON del protocol, `data/generated/participants.json` i `data/generated/operations.json`.
Sortida: una proposta amb la forma de `frontend/public/mock/proposal_E01.json`.
Els resultats precalculats dels escenaris de la demo es guarden a `data/scenarios/`.
