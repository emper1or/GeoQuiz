"""Answer model (Sprint 2)."""

from __future__ import annotations

import uuid
from datetime import datetime
from math import asin, cos, radians, sin, sqrt

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate distance in km between two geographic points using Haversine formula."""
    R = 6371.0  # Earth radius in km
    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)
    a = (
        sin(dlat / 2) ** 2
        + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
    )
    c = 2 * asin(sqrt(a))
    return R * c


class Answer(Base):
    __tablename__ = "answers"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    session_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("sessions.id", ondelete="CASCADE"),
        index=True,
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
    )
    object_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("quiz_objects.id", ondelete="CASCADE"),
    )
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    distance_km: Mapped[float] = mapped_column(Float, default=0.0)
    is_correct: Mapped[bool] = mapped_column(Boolean, default=False)
    submitted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    session: Mapped["Session"] = relationship("Session")
    student: Mapped["User"] = relationship("User")
    quiz_object: Mapped["QuizObject"] = relationship("QuizObject")

    def calculate_correctness(self, error_radius_km: float) -> None:
        """Calculate distance and correctness based on target object."""
        self.distance_km = haversine_distance_km(
            self.latitude,
            self.longitude,
            self.quiz_object.latitude,
            self.quiz_object.longitude,
        )
        self.is_correct = self.distance_km <= error_radius_km


# Import for type hints (avoid circular import)
from app.models.quiz import QuizObject  # noqa: E402
from app.models.session import Session  # noqa: E402
from app.models.user import User  # noqa: E402
