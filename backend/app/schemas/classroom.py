"""Classroom and student account schemas."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class ClassroomCreate(BaseModel):
    name: str
    description: str | None = None


class ClassroomOut(BaseModel):
    id: uuid.UUID
    teacher_id: uuid.UUID
    name: str
    description: str | None
    student_count: int
    created_at: datetime

    model_config = {"from_attributes": True}


class ClassroomDetail(BaseModel):
    id: uuid.UUID
    teacher_id: uuid.UUID
    name: str
    description: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class StudentAccountCreate(BaseModel):
    first_name: str
    last_name: str
    middle_name: str | None = None


class StudentAccountUpdate(BaseModel):
    first_name: str
    last_name: str
    middle_name: str | None = None
    is_active: bool = True


class StudentAccountWithCredentials(BaseModel):
    id: uuid.UUID
    classroom_id: uuid.UUID
    login: str
    password: str  # plain text password for display (only at creation)
    first_name: str
    last_name: str
    middle_name: str | None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class StudentAccountOut(BaseModel):
    id: uuid.UUID
    classroom_id: uuid.UUID
    login: str
    first_name: str
    last_name: str
    middle_name: str | None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class StudentLoginRequest(BaseModel):
    login: str
    password: str


class StudentLoginResponse(BaseModel):
    access_token: str
    refresh_token: str
    student_id: uuid.UUID
    first_name: str
    last_name: str
    classroom_id: uuid.UUID
    classroom_name: str
