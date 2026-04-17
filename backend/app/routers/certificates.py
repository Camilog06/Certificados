from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..auth import require_roles
from ..database import get_db
from ..pdf_utils import build_certificate_pdf

router = APIRouter(tags=["certificates"])


@router.get("/certificate-types", response_model=list[schemas.CertificateTypeRead])
def list_certificate_types(
    db: Session = Depends(get_db),
    _user=Depends(require_roles(["admin", "administrativo", "director"])),
):
    return crud.list_certificate_types(db)


@router.post("/certificate-types", response_model=schemas.CertificateTypeRead, status_code=status.HTTP_201_CREATED)
def create_certificate_type(
    payload: schemas.CertificateTypeCreate,
    db: Session = Depends(get_db),
    _user=Depends(require_roles(["admin"])),
):
    existing = crud.get_certificate_type_by_name(db, payload.name)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ese tipo de certificado ya existe")
    return crud.create_certificate_type(db, payload)


@router.post("/certificates", response_model=schemas.CertificateRead, status_code=status.HTTP_201_CREATED)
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


@router.put("/certificates/{certificate_id}", response_model=schemas.CertificateRead)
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


@router.get("/certificates", response_model=schemas.CertificateListResponse)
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


@router.get("/certificates/{certificate_id}", response_model=schemas.CertificateRead)
def get_certificate(
    certificate_id: int,
    db: Session = Depends(get_db),
    _user=Depends(require_roles(["admin", "administrativo", "director"])),
):
    detail = crud.get_certificate_detail(db, certificate_id)
    if not detail:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificado no encontrado")
    return detail


@router.get("/certificates/{certificate_id}/pdf")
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
