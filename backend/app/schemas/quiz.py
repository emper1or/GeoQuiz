import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class QuizObjectIn(BaseModel):
    name: str = Field(max_length=255)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    error_radius_km: float = Field(default=50.0, ge=0)
    order_index: int = Field(default=0, ge=0)


class QuizCreate(BaseModel):
    title: str = Field(max_length=255)
    description: str | None = Field(default=None, max_length=4000)
    class_name: str = Field(default="", max_length=255)
    error_radius_km: float = Field(default=50.0, ge=0)
    time_limit_sec: int = Field(default=60, ge=1)
    status: str = Field(default="draft", pattern="^(draft|published|archived)$")
    objects: list[QuizObjectIn] = Field(default_factory=list)


class QuizUpdate(BaseModel):
    title: str | None = Field(default=None, max_length=255)
    description: str | None = Field(default=None, max_length=4000)
    class_name: str | None = Field(default=None, max_length=255)
    error_radius_km: float | None = Field(default=None, ge=0)
    time_limit_sec: int | None = Field(default=None, ge=1)
    status: str | None = Field(default=None, pattern="^(draft|published|archived)$")
    objects: list[QuizObjectIn] | None = None


class QuizObjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    latitude: float
    longitude: float
    error_radius_km: float
    order_index: int
    created_at: datetime


class QuizDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    teacher_id: uuid.UUID
    title: str
    description: str | None
    class_name: str
    error_radius_km: float
    time_limit_sec: int
    status: str
    created_at: datetime
    objects: list[QuizObjectOut] = Field(default_factory=list)


class QuizListItem(BaseModel):
    id: uuid.UUID
    title: str
    class_name: str
    status: str
    created_at: datetime
    object_count: int
