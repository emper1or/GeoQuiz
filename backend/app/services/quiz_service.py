import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.quiz import Quiz, QuizObject
from app.models.user import User
from app.schemas.quiz import QuizCreate, QuizListItem, QuizObjectIn, QuizUpdate


def _apply_objects(quiz: Quiz, items: list[QuizObjectIn]) -> None:
    quiz.objects.clear()
    for item in items:
        quiz.objects.append(
            QuizObject(
                name=item.name,
                latitude=item.latitude,
                longitude=item.longitude,
                error_radius_km=item.error_radius_km,
                order_index=item.order_index,
            )
        )


def create_quiz(db: Session, teacher: User, data: QuizCreate) -> Quiz:
    quiz = Quiz(
        teacher_id=teacher.id,
        title=data.title,
        description=data.description,
        class_name=data.class_name,
        error_radius_km=data.error_radius_km,
        time_limit_sec=data.time_limit_sec,
        status=data.status,
    )
    if data.objects:
        _apply_objects(quiz, data.objects)
    db.add(quiz)
    db.commit()
    db.refresh(quiz)
    return quiz


def list_quizzes(db: Session, teacher: User) -> list[QuizListItem]:
    quizzes = db.scalars(
        select(Quiz)
        .where(Quiz.teacher_id == teacher.id)
        .options(selectinload(Quiz.objects))
        .order_by(Quiz.created_at.desc())
    ).all()
    return [
        QuizListItem(
            id=q.id,
            title=q.title,
            class_name=q.class_name,
            status=q.status,
            created_at=q.created_at,
            object_count=len(q.objects),
        )
        for q in quizzes
    ]


def get_quiz(db: Session, teacher: User, quiz_id: uuid.UUID) -> Quiz | None:
    return db.scalars(
        select(Quiz)
        .options(selectinload(Quiz.objects))
        .where(Quiz.id == quiz_id, Quiz.teacher_id == teacher.id)
    ).first()


def update_quiz(
    db: Session, teacher: User, quiz_id: uuid.UUID, data: QuizUpdate
) -> Quiz | None:
    quiz = get_quiz(db, teacher, quiz_id)
    if not quiz:
        return None
    if data.title is not None:
        quiz.title = data.title
    if data.description is not None:
        quiz.description = data.description
    if data.class_name is not None:
        quiz.class_name = data.class_name
    if data.error_radius_km is not None:
        quiz.error_radius_km = data.error_radius_km
    if data.time_limit_sec is not None:
        quiz.time_limit_sec = data.time_limit_sec
    if data.status is not None:
        quiz.status = data.status
    if data.objects is not None:
        _apply_objects(quiz, data.objects)
    db.add(quiz)
    db.commit()
    db.refresh(quiz)
    return quiz


def delete_quiz(db: Session, teacher: User, quiz_id: uuid.UUID) -> bool:
    quiz = get_quiz(db, teacher, quiz_id)
    if not quiz:
        return False
    db.delete(quiz)
    db.commit()
    return True
