"""API d'AssaigHub (FastAPI).

    uvicorn backend.api.main:app --reload     (des de l'arrel del repositori)

El rol arriba a la capçalera X-Role: coord, section:<id> o participant:<id>.
Cada grup de rutes de l'especificació va en un fitxer de routers/
(studies, participants, resources, incidents, proposals, alerts, requests, changelog, notifications).
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="AssaigHub API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}
