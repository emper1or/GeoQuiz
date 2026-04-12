"""Result schemas (Sprint 3.1)."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class AnswerResultOut(BaseModel):
    id: uuid.UUID
    session_id: uuid.UUID
    student_id: uuid.UUID
    student_email: str = ""
    student_name: str = ""
    object_id: uuid.UUID
    object_name: str = ""
    latitude: float
    longitude: float
    distance_km: float
    is_correct: bool
    submitted_at: datetime

    model_config = {"from_attributes": True}


class StudentResultSummary(BaseModel):
    user_id: uuid.UUID
    email: str
    first_name: str
    last_name: str
    total_answers: int
    correct_answers: int
    avg_distance_km: float
    best_distance_km: float
    worst_distance_km: float


class SessionResults(BaseModel):
    session_id: uuid.UUID
    session_code: str
    quiz_title: str
    status: str
    total_students: int
    total_objects: int
    answers: list[AnswerResultOut]
    student_summaries: list[StudentResultSummary]
