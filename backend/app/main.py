from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .bootstrap import initialize_database
from .config import settings
from .routers import audit, auth, certificates, health, students

app = FastAPI(title="Sistema de Certificados API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    initialize_database()


app.include_router(health.router)
app.include_router(auth.router)
app.include_router(students.router)
app.include_router(certificates.router)
app.include_router(audit.router)
