import csv
from io import StringIO

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..auth import require_roles
from ..database import get_db

router = APIRouter(tags=["students"])


@router.get("/students", response_model=schemas.StudentListResponse)
def list_students(
    search: str | None = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    _user=Depends(require_roles(["admin", "administrativo", "director"])),
):
    return crud.get_students_paginated(db, search=search, skip=skip, limit=limit)


@router.get("/students/export/csv")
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


@router.get("/students/{student_id}", response_model=schemas.StudentRead)
def get_student(
    student_id: int,
    db: Session = Depends(get_db),
    _user=Depends(require_roles(["admin", "administrativo", "director"])),
):
    student = crud.get_student_by_id(db, student_id)
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Estudiante no encontrado")
    return student


@router.post("/students", response_model=schemas.StudentRead, status_code=status.HTTP_201_CREATED)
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


@router.put("/students/{student_id}", response_model=schemas.StudentRead)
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


@router.delete("/students/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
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
