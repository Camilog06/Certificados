from io import StringIO
import csv

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from sqlalchemy.orm import Session

from . import crud, models, schemas
from .auth import create_access_token, hash_password, require_roles, verify_password
from .database import Base, engine, get_db
from .pdf_utils import build_certificate_pdf

app = FastAPI(title="Sistema de Certificados API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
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


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/auth/login", response_model=schemas.LoginResponse)
def login(payload: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = crud.get_user_by_username(db, payload.username)
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciales invalidas")

    token = create_access_token(user_id=user.id, username=user.username, role=user.role)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user,
    }


@app.get("/students", response_model=schemas.StudentListResponse)
def list_students(
    search: str | None = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    _user=Depends(require_roles(["admin", "administrativo", "director"])),
):
    return crud.get_students_paginated(db, search=search, skip=skip, limit=limit)


@app.get("/students/export/csv")
def export_students_csv(
    db: Session = Depends(get_db),
    _user=Depends(require_roles(["admin", "administrativo", "director"])),
):
    students = crud.get_students(db)
    output = StringIO()
    writer = csv.writer(output, delimiter=";")

    # Excel (configuracion regional ES) reconoce columnas al indicar separador.
    output.write("sep=;\n")
    writer.writerow(["id", "nombre_completo", "identificacion", "programa", "fecha_registro"])
    for student in students:
        writer.writerow(
            [
                student.id,
                student.full_name,
                student.identification,
                student.program,
                student.created_at.isoformat(),
            ]
        )

    csv_content = output.getvalue()
    headers = {"Content-Disposition": "attachment; filename=estudiantes.csv"}
    return Response(content="\ufeff" + csv_content, media_type="text/csv; charset=utf-8", headers=headers)


@app.get("/students/{student_id}", response_model=schemas.StudentRead)
def get_student(
    student_id: int,
    db: Session = Depends(get_db),
    _user=Depends(require_roles(["admin", "administrativo", "director"])),
):
    student = crud.get_student_by_id(db, student_id)
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Estudiante no encontrado")
    return student


@app.post("/students", response_model=schemas.StudentRead, status_code=status.HTTP_201_CREATED)
def create_student(
    payload: schemas.StudentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles(["admin", "administrativo"])),
):
    existing = crud.get_student_by_identification(db, payload.identification)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe un estudiante con esa identificacion",
        )
    student = crud.create_student(db, payload)
    crud.create_audit_log(
        db,
        action="create",
        entity_type="student",
        entity_id=student.id,
        description=f"Se registro estudiante {student.full_name}",
        performed_by_user_id=current_user.id,
    )
    return student


@app.put("/students/{student_id}", response_model=schemas.StudentRead)
def update_student(
    student_id: int,
    payload: schemas.StudentUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles(["admin", "administrativo"])),
):
    student = crud.get_student_by_id(db, student_id)
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Estudiante no encontrado")

    if payload.identification and payload.identification != student.identification:
        existing = crud.get_student_by_identification(db, payload.identification)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Ya existe un estudiante con esa identificacion",
            )

    updated = crud.update_student(db, student, payload)
    crud.create_audit_log(
        db,
        action="update",
        entity_type="student",
        entity_id=updated.id,
        description=f"Se actualizo estudiante {updated.full_name}",
        performed_by_user_id=current_user.id,
    )
    return updated


@app.delete("/students/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_student(
    student_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles(["admin"])),
):
    student = crud.get_student_by_id(db, student_id)
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Estudiante no encontrado")
    student_name = student.full_name
    crud.delete_student(db, student)
    crud.create_audit_log(
        db,
        action="delete",
        entity_type="student",
        entity_id=student_id,
        description=f"Se elimino estudiante {student_name}",
        performed_by_user_id=current_user.id,
    )
    return None


@app.get("/certificate-types", response_model=list[schemas.CertificateTypeRead])
def list_certificate_types(
    db: Session = Depends(get_db),
    _user=Depends(require_roles(["admin", "administrativo", "director"])),
):
    return crud.list_certificate_types(db)


@app.post("/certificate-types", response_model=schemas.CertificateTypeRead, status_code=status.HTTP_201_CREATED)
def create_certificate_type(
    payload: schemas.CertificateTypeCreate,
    db: Session = Depends(get_db),
    _user=Depends(require_roles(["admin"])),
):
    existing = crud.get_certificate_type_by_name(db, payload.name)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ese tipo de certificado ya existe")
    return crud.create_certificate_type(db, payload)


@app.post("/certificates", response_model=schemas.CertificateRead, status_code=status.HTTP_201_CREATED)
def create_certificate(
    payload: schemas.CertificateCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles(["admin", "administrativo"])),
):
    student = crud.get_student_by_id(db, payload.student_id)
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Estudiante no encontrado")

    cert_type = crud.get_certificate_type_by_id(db, payload.certificate_type_id)
    if not cert_type:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tipo de certificado no encontrado")

    certificate = crud.create_certificate(db, payload, issued_by_user_id=current_user.id)
    detail = crud.get_certificate_detail(db, certificate.id)
    crud.create_audit_log(
        db,
        action="create",
        entity_type="certificate",
        entity_id=certificate.id,
        description=f"Se genero certificado #{certificate.id} para {detail['student_name']}",
        performed_by_user_id=current_user.id,
    )
    return detail


@app.put("/certificates/{certificate_id}", response_model=schemas.CertificateRead)
def update_certificate(
    certificate_id: int,
    payload: schemas.CertificateUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles(["admin", "administrativo"])),
):
    certificate = crud.get_certificate_by_id(db, certificate_id)
    if not certificate:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificado no encontrado")

    if payload.student_id is not None:
        student = crud.get_student_by_id(db, payload.student_id)
        if not student:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Estudiante no encontrado")

    if payload.certificate_type_id is not None:
        cert_type = crud.get_certificate_type_by_id(db, payload.certificate_type_id)
        if not cert_type:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tipo de certificado no encontrado")

    updated = crud.update_certificate(db, certificate, payload)
    detail = crud.get_certificate_detail(db, updated.id)
    crud.create_audit_log(
        db,
        action="update",
        entity_type="certificate",
        entity_id=updated.id,
        description=f"Se actualizo certificado #{updated.id}",
        performed_by_user_id=current_user.id,
    )
    return detail


@app.get("/certificates", response_model=schemas.CertificateListResponse)
def list_certificates(
    search: str | None = Query(default=None),
    student_name: str | None = Query(default=None),
    certificate_type_id: int | None = Query(default=None),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    _user=Depends(require_roles(["admin", "administrativo", "director"])),
):
    return crud.list_certificates(
        db,
        search=search,
        student_name=student_name,
        certificate_type_id=certificate_type_id,
        date_from=date_from,
        date_to=date_to,
        skip=skip,
        limit=limit,
    )


@app.get("/audit-logs", response_model=list[schemas.AuditLogRead])
def list_audit_logs(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=30, ge=1, le=100),
    db: Session = Depends(get_db),
    _user=Depends(require_roles(["admin"])),
):
    return crud.list_audit_logs(db, skip=skip, limit=limit)


@app.get("/certificates/{certificate_id}", response_model=schemas.CertificateRead)
def get_certificate(
    certificate_id: int,
    db: Session = Depends(get_db),
    _user=Depends(require_roles(["admin", "administrativo", "director"])),
):
    detail = crud.get_certificate_detail(db, certificate_id)
    if not detail:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificado no encontrado")
    return detail


@app.get("/certificates/{certificate_id}/pdf")
def download_certificate_pdf(
    certificate_id: int,
    db: Session = Depends(get_db),
    _user=Depends(require_roles(["admin", "administrativo", "director"])),
):
    detail = crud.get_certificate_detail(db, certificate_id)
    if not detail:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificado no encontrado")

    pdf_bytes = build_certificate_pdf(detail)
    headers = {"Content-Disposition": f"attachment; filename=certificado_{certificate_id}.pdf"}
    return Response(content=pdf_bytes, media_type="application/pdf", headers=headers)
