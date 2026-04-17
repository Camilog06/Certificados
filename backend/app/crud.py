from datetime import date, datetime, time, timedelta

from sqlalchemy import and_, delete, func, or_, select
from sqlalchemy.orm import Session

from . import models, schemas


def get_students(db: Session):
    return db.execute(select(models.Student).order_by(models.Student.id.desc())).scalars().all()


def get_students_paginated(db: Session, search: str | None = None, skip: int = 0, limit: int = 20):
    stmt = select(models.Student)
    count_stmt = select(func.count(models.Student.id))

    if search:
        pattern = f"%{search}%"
        condition = or_(
            models.Student.full_name.ilike(pattern),
            models.Student.identification.ilike(pattern),
            models.Student.program.ilike(pattern),
        )
        stmt = stmt.where(condition)
        count_stmt = count_stmt.where(condition)

    total = db.execute(count_stmt).scalar_one()
    items = db.execute(stmt.order_by(models.Student.id.desc()).offset(skip).limit(limit)).scalars().all()
    return {"items": items, "total": total, "skip": skip, "limit": limit}


def get_student_by_id(db: Session, student_id: int):
    return db.get(models.Student, student_id)


def get_student_by_identification(db: Session, identification: str):
    return db.execute(select(models.Student).where(models.Student.identification == identification)).scalar_one_or_none()


def create_student(db: Session, payload: schemas.StudentCreate):
    student = models.Student(**payload.model_dump())
    db.add(student)
    db.commit()
    db.refresh(student)
    return student


def update_student(db: Session, student: models.Student, payload: schemas.StudentUpdate):
    data = payload.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(student, field, value)
    db.add(student)
    db.commit()
    db.refresh(student)
    return student


def delete_student(db: Session, student: models.Student):
    # Evita error por llave foranea cuando el estudiante ya tiene certificados.
    db.execute(delete(models.Certificate).where(models.Certificate.student_id == student.id))
    db.delete(student)
    db.commit()


def get_user_by_id(db: Session, user_id: int):
    return db.get(models.User, user_id)


def get_user_by_username(db: Session, username: str):
    return db.execute(select(models.User).where(models.User.username == username)).scalar_one_or_none()


def list_users(db: Session):
    return db.execute(select(models.User).order_by(models.User.id.asc())).scalars().all()


def create_user(db: Session, username: str, full_name: str, role: str, password_hash: str):
    user = models.User(
        username=username,
        full_name=full_name,
        role=role,
        password_hash=password_hash,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def list_certificate_types(db: Session):
    return db.execute(select(models.CertificateType).order_by(models.CertificateType.name.asc())).scalars().all()


def get_certificate_type_by_id(db: Session, type_id: int):
    return db.get(models.CertificateType, type_id)


def get_certificate_type_by_name(db: Session, name: str):
    return db.execute(select(models.CertificateType).where(models.CertificateType.name == name)).scalar_one_or_none()


def create_certificate_type(db: Session, payload: schemas.CertificateTypeCreate):
    item = models.CertificateType(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def create_default_certificate_types(db: Session):
    defaults = [
        ("Constancia de Estudio", "Certifica que el estudiante se encuentra matriculado."),
        ("Certificado de Notas", "Relacion de calificaciones del estudiante."),
        ("Certificado de Matricula", "Certifica el estado de matricula vigente."),
    ]
    for name, description in defaults:
        if not get_certificate_type_by_name(db, name):
            db.add(models.CertificateType(name=name, description=description))
    db.commit()


def create_certificate(db: Session, payload: schemas.CertificateCreate, issued_by_user_id: int):
    cert = models.Certificate(
        student_id=payload.student_id,
        certificate_type_id=payload.certificate_type_id,
        issued_by_user_id=issued_by_user_id,
        purpose=payload.purpose,
    )
    db.add(cert)
    db.commit()
    db.refresh(cert)
    return cert


def update_certificate(db: Session, certificate: models.Certificate, payload: schemas.CertificateUpdate):
    data = payload.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(certificate, field, value)
    db.add(certificate)
    db.commit()
    db.refresh(certificate)
    return certificate


def get_certificate_by_id(db: Session, certificate_id: int):
    return db.get(models.Certificate, certificate_id)


def list_certificates(
    db: Session,
    search: str | None = None,
    student_name: str | None = None,
    certificate_type_id: int | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    skip: int = 0,
    limit: int = 20,
):
    stmt = (
        select(
            models.Certificate.id,
            models.Certificate.student_id,
            models.Student.full_name.label("student_name"),
            models.Student.identification.label("student_identification"),
            models.Student.program,
            models.Certificate.certificate_type_id,
            models.CertificateType.name.label("certificate_type_name"),
            models.Certificate.issued_by_user_id,
            models.User.username.label("issued_by_username"),
            models.Certificate.purpose,
            models.Certificate.created_at,
        )
        .join(models.Student, models.Student.id == models.Certificate.student_id)
        .join(models.CertificateType, models.CertificateType.id == models.Certificate.certificate_type_id)
        .join(models.User, models.User.id == models.Certificate.issued_by_user_id)
        .order_by(models.Certificate.id.desc())
    )

    conditions = []
    if search:
        pattern = f"%{search}%"
        conditions.append(
            or_(
                models.Student.full_name.ilike(pattern),
                models.Student.identification.ilike(pattern),
                models.Student.program.ilike(pattern),
                models.CertificateType.name.ilike(pattern),
                models.User.username.ilike(pattern),
                models.Certificate.purpose.ilike(pattern),
            )
        )
    if student_name:
        conditions.append(models.Student.full_name.ilike(f"%{student_name}%"))
    if certificate_type_id:
        conditions.append(models.Certificate.certificate_type_id == certificate_type_id)
    if date_from:
        if "T" in date_from:
            start_dt = datetime.fromisoformat(date_from)
        else:
            start_dt = datetime.combine(date.fromisoformat(date_from), time.min)
        conditions.append(models.Certificate.created_at >= start_dt)
    if date_to:
        if "T" in date_to:
            end_dt = datetime.fromisoformat(date_to)
            conditions.append(models.Certificate.created_at <= end_dt)
        else:
            next_day = date.fromisoformat(date_to) + timedelta(days=1)
            conditions.append(models.Certificate.created_at < datetime.combine(next_day, time.min))

    if conditions:
        stmt = stmt.where(and_(*conditions))

    count_stmt = (
        select(func.count(models.Certificate.id))
        .join(models.Student, models.Student.id == models.Certificate.student_id)
        .join(models.CertificateType, models.CertificateType.id == models.Certificate.certificate_type_id)
        .join(models.User, models.User.id == models.Certificate.issued_by_user_id)
    )
    if conditions:
        count_stmt = count_stmt.where(and_(*conditions))

    total = db.execute(count_stmt).scalar_one()
    rows = db.execute(stmt.offset(skip).limit(limit)).all()
    items = [dict(row._mapping) for row in rows]
    return {"items": items, "total": total, "skip": skip, "limit": limit}


def get_certificate_detail(db: Session, certificate_id: int):
    stmt = (
        select(
            models.Certificate.id,
            models.Certificate.student_id,
            models.Student.full_name.label("student_name"),
            models.Student.identification.label("student_identification"),
            models.Student.program,
            models.Certificate.certificate_type_id,
            models.CertificateType.name.label("certificate_type_name"),
            models.Certificate.issued_by_user_id,
            models.User.username.label("issued_by_username"),
            models.Certificate.purpose,
            models.Certificate.created_at,
        )
        .join(models.Student, models.Student.id == models.Certificate.student_id)
        .join(models.CertificateType, models.CertificateType.id == models.Certificate.certificate_type_id)
        .join(models.User, models.User.id == models.Certificate.issued_by_user_id)
        .where(models.Certificate.id == certificate_id)
    )
    row = db.execute(stmt).one_or_none()
    return dict(row._mapping) if row else None


def create_audit_log(
    db: Session,
    action: str,
    entity_type: str,
    description: str,
    performed_by_user_id: int | None,
    entity_id: int | None = None,
):
    item = models.AuditLog(
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        description=description,
        performed_by_user_id=performed_by_user_id,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def list_audit_logs(db: Session, skip: int = 0, limit: int = 30):
    stmt = (
        select(
            models.AuditLog.id,
            models.AuditLog.action,
            models.AuditLog.entity_type,
            models.AuditLog.entity_id,
            models.AuditLog.description,
            models.AuditLog.performed_by_user_id,
            models.User.username.label("performed_by_username"),
            models.AuditLog.created_at,
        )
        .select_from(models.AuditLog)
        .join(models.User, models.User.id == models.AuditLog.performed_by_user_id, isouter=True)
        .order_by(models.AuditLog.id.desc())
        .offset(skip)
        .limit(limit)
    )
    rows = db.execute(stmt).all()
    return [dict(row._mapping) for row in rows]
