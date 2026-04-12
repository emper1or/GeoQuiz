"""Answer schemas (Sprint 2)."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class AnswerCreate(BaseModel):
    session_id: uuid.UUID
    object_id: uuid.UUID
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)


class AnswerOut(BaseModel):
    id: uuid.UUID
    session_id: uuid.UUID
    student_id: uuid.UUID
    object_id: uuid.UUID
    latitude: float
    longitude: float
    distance_km: float
    is_correct: bool
    submitted_at: datetime

    model_config = {"from_attributes": True}
