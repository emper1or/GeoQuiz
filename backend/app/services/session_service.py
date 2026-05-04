"""Session service (Sprint 2)."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.session import Session, SessionStudent
from app.models.user import User
from app.services.crm_service import sync_session_to_espocrm


def create_session(
    db: Session,
    teacher: User,
    quiz_id: uuid.UUID,
    code: str,
) -> Session:
    session = Session(
        quiz_id=quiz_id,
        teacher_id=teacher.id,
        code=code,
        status="pending",
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    sync_session_to_espocrm(session)
    return session


def get_session(
    db: Session,
    session_id: uuid.UUID,
) -> Session | None:
    return db.get(Session, session_id)


def get_session_by_code(
    db: Session,
    code: str,
) -> Session | None:
    stmt = select(Session).where(Session.code == code)
    return db.execute(stmt).scalar_one_or_none()


def list_teacher_sessions(
    db: Session,
    teacher: User,
) -> list[Session]:
    stmt = (
        select(Session)
        .where(Session.teacher_id == teacher.id)
        .order_by(Session.created_at.desc())
    )
    return list(db.execute(stmt).scalars().all())


def start_session(
    db: Session,
    teacher: User,
    session_id: uuid.UUID,
) -> Session | None:
    session = db.get(Session, session_id)
    if not session or session.teacher_id != teacher.id:
        return None
    if session.status != "pending":
        return None
    session.status = "active"
    session.started_at = datetime.now(timezone.utc)
    db.add(session)
    db.commit()
    db.refresh(session)
    sync_session_to_espocrm(session)
    return session


def end_session(
    db: Session,
    teacher: User,
    session_id: uuid.UUID,
) -> Session | None:
    session = db.get(Session, session_id)
    if not session or session.teacher_id != teacher.id:
        return None
    if session.status != "active":
        return None
    session.status = "ended"
    session.ended_at = datetime.now(timezone.utc)
    db.add(session)
    db.commit()
    db.refresh(session)
    sync_session_to_espocrm(session)
    return session


def get_session_students(
    db: Session,
    session_id: uuid.UUID,
) -> list[SessionStudent]:
    stmt = (
        select(SessionStudent)
        .options(joinedload(SessionStudent.user))
        .where(SessionStudent.session_id == session_id)
        .order_by(SessionStudent.joined_at)
    )
    return list(db.execute(stmt).scalars().all())


def join_session(
    db: Session,
    session: Session,
    user: User,
) -> SessionStudent | None:
    stmt = select(SessionStudent).where(
        SessionStudent.session_id == session.id,
        SessionStudent.user_id == user.id,
    )
    existing = db.execute(stmt).scalar_one_or_none()
    if existing:
        existing.is_connected = True
        db.add(existing)
        db.commit()
        db.refresh(existing)
        return existing

    entry = SessionStudent(
        session_id=session.id,
        user_id=user.id,
        is_connected=True,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


def leave_session(
    db: Session,
    session_id: uuid.UUID,
    user_id: uuid.UUID,
) -> None:
    stmt = select(SessionStudent).where(
        SessionStudent.session_id == session_id,
        SessionStudent.user_id == user_id,
    )
    entry = db.execute(stmt).scalar_one_or_none()
    if entry:
        entry.is_connected = False
        db.add(entry)
        db.commit()
