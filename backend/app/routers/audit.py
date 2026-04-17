from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..auth import require_roles
from ..database import get_db

router = APIRouter(tags=["audit"])


@router.get("/audit-logs", response_model=list[schemas.AuditLogRead])
def list_audit_logs(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=30, ge=1, le=100),
    db: Session = Depends(get_db),
    _user=Depends(require_roles(["admin"])),
):
    return crud.list_audit_logs(db, skip=skip, limit=limit)
