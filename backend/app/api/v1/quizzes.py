import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_teacher
from app.models.user import User
from app.schemas.quiz import QuizCreate, QuizDetail, QuizListItem, QuizUpdate
from app.services import quiz_service

router = APIRouter()


@router.get("", response_model=list[QuizListItem])
def list_quizzes(
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> list[QuizListItem]:
    return quiz_service.list_quizzes(db, teacher)


@router.post("", response_model=QuizDetail, status_code=status.HTTP_201_CREATED)
def create_quiz(
    data: QuizCreate,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> QuizDetail:
    quiz = quiz_service.create_quiz(db, teacher, data)
    return QuizDetail.model_validate(quiz)


@router.get("/{quiz_id}", response_model=QuizDetail)
def get_quiz(
    quiz_id: uuid.UUID,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> QuizDetail:
    quiz = quiz_service.get_quiz(db, teacher, quiz_id)
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
    return QuizDetail.model_validate(quiz)


@router.put("/{quiz_id}", response_model=QuizDetail)
def update_quiz(
    quiz_id: uuid.UUID,
    data: QuizUpdate,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> QuizDetail:
    quiz = quiz_service.update_quiz(db, teacher, quiz_id, data)
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
    return QuizDetail.model_validate(quiz)


@router.delete("/{quiz_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_quiz(
    quiz_id: uuid.UUID,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> None:
    ok = quiz_service.delete_quiz(db, teacher, quiz_id)
    if not ok:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
