from sqlalchemy.orm import Session

from . import crud
from .auth import hash_password
from .database import Base, engine


def initialize_database() -> None:
    Base.metadata.create_all(bind=engine)

    with Session(engine) as db:
        if not crud.list_users(db):
            # Usuarios semilla para pruebas iniciales por rol.
            crud.create_user(
                db,
                username="admin",
                full_name="Administrador General",
                role="admin",
                password_hash=hash_password("Admin123*"),
            )
            crud.create_user(
                db,
                username="secretaria",
                full_name="Personal Administrativo",
                role="administrativo",
                password_hash=hash_password("Admin123*"),
            )
            crud.create_user(
                db,
                username="director",
                full_name="Director Academico",
                role="director",
                password_hash=hash_password("Admin123*"),
            )
            crud.create_default_certificate_types(db)
