# AssaigHub · ordres del projecte (executar des de l'arrel)
PY  := .venv/bin/python
PIP := .venv/bin/pip

.PHONY: help setup import mocks db precalc reset-demo api web dev demo test

help:
	@echo "make setup       entorn Python (.venv) i dependències del frontend"
	@echo "make import      CSV -> protocols/ i data/generated/"
	@echo "make mocks       JSON d'exemple a frontend/public/mock/"
	@echo "make db          crea de nou la base de dades (data/assaighub.db)"
	@echo "make precalc     precalcula els escenaris de la demo (data/scenarios/, uns minuts)"
	@echo "make reset-demo  regenera les dades i la base de dades"
	@echo "make demo        backend amb els escenaris precalculats + frontend"
	@echo "make api         backend a http://localhost:8000"
	@echo "make web         frontend a http://localhost:5173"
	@echo "make dev         backend i frontend alhora"
	@echo "make test        tests del backend"

setup:
	python3 -m venv .venv
	$(PIP) install --no-cache-dir -r backend/requirements.txt
	cd frontend && npm install

import:
	$(PY) backend/importer/import_csv.py

mocks:
	$(PY) backend/importer/make_mocks.py

db:
	$(PY) -m backend.db.seed

precalc:
	$(PY) -m backend.engine.precalc

reset-demo: import mocks db

api:
	$(PY) -m uvicorn backend.api.main:app --reload --port 8000

web:
	cd frontend && npm run dev

dev:
	$(MAKE) -j2 api web

# Demo: obre http://localhost:8000/ (les pàgines les serveix la mateixa API)
demo: db
	ASSAIGHUB_PRECALC=1 $(MAKE) api

test:
	$(PY) -m pytest -q backend/tests
