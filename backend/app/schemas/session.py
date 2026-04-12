"""Session schemas (Sprint 2)."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class SessionCreate(BaseModel):
    quiz_id: uuid.UUID
    code: str = Field(..., min_length=6, max_length=6)


class SessionOut(BaseModel):
    id: uuid.UUID
    quiz_id: uuid.UUID
    teacher_id: uuid.UUID
    code: str
    status: str
    started_at: datetime | None
    ended_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}


class SessionDetail(BaseModel):
    id: uuid.UUID
    quiz_id: uuid.UUID
    teacher_id: uuid.UUID
    code: str
    status: str
    started_at: datetime | None
    ended_at: datetime | None
    created_at: datetime
    quiz_title: str | None = None
    student_count: int = 0

    model_config = {"from_attributes": True}


class SessionStudentOut(BaseModel):
    id: uuid.UUID
    session_id: uuid.UUID
    user_id: uuid.UUID
    email: str = ""
    first_name: str = ""
    last_name: str = ""
    joined_at: datetime
    is_connected: bool

    model_config = {"from_attributes": True}
