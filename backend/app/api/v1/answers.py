import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.websocket import manager
from app.models.answer import Answer
from app.models.user import User
from app.schemas.answer import AnswerCreate, AnswerOut
from app.services import session_service

router = APIRouter()


@router.post("", response_model=AnswerOut, status_code=status.HTTP_201_CREATED)
def submit_answer(
    data: AnswerCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> AnswerOut:
    # Verify session exists and is active
    session = session_service.get_session(db, data.session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )
    if session.status != "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Session is not active",
        )

    # Verify quiz object exists and belongs to the session's quiz
    from app.models.quiz import QuizObject

    quiz_obj = db.get(QuizObject, data.object_id)
    if not quiz_obj or quiz_obj.quiz_id != session.quiz_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz object not found",
        )

    # Check if student already submitted for this object
    from sqlalchemy import select

    stmt = select(Answer).where(
        Answer.session_id == data.session_id,
        Answer.student_id == user.id,
        Answer.object_id == data.object_id,
    )
    existing = db.execute(stmt).scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Answer already submitted for this object",
        )

    # Create answer
    answer = Answer(
        session_id=data.session_id,
        student_id=user.id,
        object_id=data.object_id,
        latitude=data.latitude,
        longitude=data.longitude,
        quiz_object=quiz_obj,
    )

    # Calculate correctness
    quiz = session.quiz
    answer.calculate_correctness(quiz.error_radius_km)

    db.add(answer)
    db.commit()
    db.refresh(answer)

    # Broadcast answer event to session (safe for sync contexts)
    import asyncio

    try:
        asyncio.get_running_loop()
        asyncio.create_task(
            manager.broadcast(
                str(data.session_id),
                {
                    "type": "answer_submitted",
                    "data": {
                        "answer_id": str(answer.id),
                        "student_id": str(user.id),
                        "object_id": str(data.object_id),
                        "is_correct": answer.is_correct,
                        "distance_km": answer.distance_km,
                    },
                },
            )
        )
    except RuntimeError:
        pass

    return AnswerOut.model_validate(answer)
