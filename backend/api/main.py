"""API d'AssaigHub (FastAPI). Formes: docs/contracte-api.md.

    make api      (o: uvicorn backend.api.main:app --reload, des de l'arrel del repositori)

El rol arriba a la capçalera X-Role: coord, section:<id> o participant:<id>.
Si la base de dades no existeix, es crea en arrencar.
També serveix les pàgines de frontend/: obre http://localhost:8000/ (mateix origen, sense CORS).
"""
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException

from backend.db.connection import db_path
from backend.db.seed import reset

from .deps import ApiError
from .routers import clinic, general, gestio, jobs, participants, proposals, resources, studies


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not db_path().exists():
        reset()
    yield


app = FastAPI(title="AssaigHub API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _error(status: int, code: str, message: str, details=None) -> JSONResponse:
    body = {"code": code, "message": message}
    if details is not None:
        body["details"] = details
    return JSONResponse(status_code=status, content={"error": body})


@app.exception_handler(ApiError)
async def api_error(request: Request, exc: ApiError):
    return _error(exc.status, exc.code, exc.message, exc.details)


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    details = [{"field": ".".join(str(x) for x in e["loc"]), "problem": e["msg"]} for e in exc.errors()]
    return _error(400, "invalid_request", "Les dades enviades no tenen el format esperat.", details)


@app.exception_handler(HTTPException)
async def http_error(request: Request, exc: HTTPException):
    return _error(exc.status_code, "http_error", str(exc.detail))


for r in (general, studies, participants, resources, proposals, gestio, jobs, clinic):
    app.include_router(r.router)
app.include_router(gestio.router_seccions)
app.include_router(gestio.router_xat)


# Les pàgines HTML, l'última: només respon a les rutes que no són de l'API.
FRONTEND = Path(__file__).resolve().parents[2] / "frontend"
app.mount("/", StaticFiles(directory=FRONTEND, html=True), name="frontend")
