"""Result service (Sprint 3.1)."""

from __future__ import annotations

import uuid
from statistics import mean

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.answer import Answer
from app.models.quiz import Quiz, QuizObject
from app.models.session import Session as SessionModel
from app.models.session import SessionStudent
from app.models.user import User
from app.schemas.result import AnswerResultOut, SessionResults, StudentResultSummary


def get_session_results(
    db: Session,
    session_id: uuid.UUID,
) -> SessionResults | None:
    # Get session
    session = db.get(SessionModel, session_id)
    if not session:
        return None

    # Get quiz
    quiz = db.get(Quiz, session.quiz_id)

    # Get all answers for this session with joined data
    stmt = (
        select(Answer, User, QuizObject)
        .join(User, Answer.student_id == User.id)
        .join(QuizObject, Answer.object_id == QuizObject.id)
        .where(Answer.session_id == session_id)
        .order_by(Answer.submitted_at)
    )
    rows = db.execute(stmt).all()

    answer_results = []
    student_answers_map: dict[uuid.UUID, list] = {}

    for answer, user, obj in rows:
        out = AnswerResultOut(
            id=answer.id,
            session_id=answer.session_id,
            student_id=answer.student_id,
            student_email=user.email,
            student_name=f"{user.first_name} {user.last_name}".strip(),
            object_id=answer.object_id,
            object_name=obj.name,
            latitude=answer.latitude,
            longitude=answer.longitude,
            distance_km=answer.distance_km,
            is_correct=answer.is_correct,
            submitted_at=answer.submitted_at,
        )
        answer_results.append(out)

        student_answers_map.setdefault(user.id, []).append(answer)

    # Get session students
    students_stmt = (
        select(SessionStudent, User)
        .join(User, SessionStudent.user_id == User.id)
        .where(SessionStudent.session_id == session_id)
    )
    student_rows = db.execute(students_stmt).all()

    student_summaries = []
    for ss, user in student_rows:
        s_answers = student_answers_map.get(ss.user_id, [])
        if not s_answers:
            continue

        distances = [a.distance_km for a in s_answers]
        correct_count = sum(1 for a in s_answers if a.is_correct)
        object_count = len(quiz.objects) if quiz else 0

        summary = StudentResultSummary(
            user_id=ss.user_id,
            email=user.email,
            first_name=user.first_name,
            last_name=user.last_name,
            total_answers=len(s_answers),
            correct_answers=correct_count,
            avg_distance_km=round(mean(distances), 2),
            best_distance_km=round(min(distances), 2),
            worst_distance_km=round(max(distances), 2),
        )
        student_summaries.append(summary)

    object_count = len(quiz.objects) if quiz else 0

    return SessionResults(
        session_id=session.id,
        session_code=session.code,
        quiz_title=quiz.title if quiz else "",
        status=session.status,
        total_students=len(student_summaries),
        total_objects=object_count,
        answers=answer_results,
        student_summaries=student_summaries,
    )
