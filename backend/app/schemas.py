from datetime import datetime

from pydantic import BaseModel, Field


class UserBase(BaseModel):
    username: str
    full_name: str
    role: str


class UserRead(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class LoginRequest(BaseModel):
    username: str = Field(min_length=3, max_length=60)
    password: str = Field(min_length=4, max_length=128)


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead


class StudentBase(BaseModel):
    full_name: str = Field(min_length=3, max_length=120)
    identification: str = Field(min_length=5, max_length=30)
    program: str = Field(min_length=3, max_length=120)


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=3, max_length=120)
    identification: str | None = Field(default=None, min_length=5, max_length=30)
    program: str | None = Field(default=None, min_length=3, max_length=120)


class StudentRead(StudentBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class StudentListResponse(BaseModel):
    items: list[StudentRead]
    total: int
    skip: int
    limit: int


class CertificateTypeBase(BaseModel):
    name: str = Field(min_length=3, max_length=80)
    description: str | None = Field(default=None, max_length=500)


class CertificateTypeCreate(CertificateTypeBase):
    pass


class CertificateTypeRead(CertificateTypeBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class CertificateCreate(BaseModel):
    student_id: int
    certificate_type_id: int
    purpose: str | None = Field(default=None, max_length=255)


class CertificateUpdate(BaseModel):
    student_id: int | None = None
    certificate_type_id: int | None = None
    purpose: str | None = Field(default=None, max_length=255)


class CertificateRead(BaseModel):
    id: int
    student_id: int
    student_name: str
    student_identification: str
    program: str
    certificate_type_id: int
    certificate_type_name: str
    issued_by_user_id: int
    issued_by_username: str
    purpose: str | None
    created_at: datetime


class CertificateFilter(BaseModel):
    student_name: str | None = None
    certificate_type_id: int | None = None
    date_from: str | None = None
    date_to: str | None = None


class CertificateListResponse(BaseModel):
    items: list[CertificateRead]
    total: int
    skip: int
    limit: int


class AuditLogRead(BaseModel):
    id: int
    action: str
    entity_type: str
    entity_id: int | None
    description: str
    performed_by_user_id: int | None
    performed_by_username: str | None
    created_at: datetime
