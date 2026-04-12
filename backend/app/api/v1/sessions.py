import asyncio
import json
import uuid

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    WebSocket,
    WebSocketDisconnect,
    status,
)
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_teacher, get_current_user
from app.core.websocket import manager
from app.models.session import Session, SessionStudent
from app.models.user import User
from app.schemas.quiz import QuizDetail
from app.schemas.session import (
    SessionCreate,
    SessionDetail,
    SessionOut,
    SessionStudentOut,
)
from app.services import session_service

router = APIRouter()


@router.post("", response_model=SessionOut, status_code=status.HTTP_201_CREATED)
def create_session(
    data: SessionCreate,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> SessionOut:
    # Check if code is already taken
    existing = session_service.get_session_by_code(db, data.code)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Session code already exists",
        )

    # Verify quiz exists and belongs to teacher
    from app.models.quiz import Quiz

    quiz = db.get(Quiz, data.quiz_id)
    if not quiz or quiz.teacher_id != teacher.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz not found",
        )

    session = session_service.create_session(db, teacher, data.quiz_id, data.code)
    return SessionOut.model_validate(session)


@router.get("", response_model=list[SessionOut])
def list_sessions(
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> list[SessionOut]:
    sessions = session_service.list_teacher_sessions(db, teacher)
    return [SessionOut.model_validate(s) for s in sessions]


@router.get("/{session_id}", response_model=SessionDetail)
def get_session(
    session_id: uuid.UUID,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> SessionDetail:
    session = session_service.get_session(db, session_id)
    if not session or session.teacher_id != teacher.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    students = session_service.get_session_students(db, session_id)
    detail = SessionDetail.model_validate(session)
    detail.student_count = len(students)
    return detail


@router.get("/{session_id}/info", response_model=SessionDetail)
def get_session_info(
    session_id: uuid.UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> SessionDetail:
    """Get session info for students (without teacher-only checks)."""
    session = session_service.get_session(db, session_id)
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

    # Check if user is a student in this session
    stmt = select(SessionStudent).where(
        SessionStudent.session_id == session_id,
        SessionStudent.user_id == user.id,
    )
    student_entry = db.execute(stmt).scalar_one_or_none()
    if not student_entry:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a participant in this session",
        )

    students = session_service.get_session_students(db, session_id)
    detail = SessionDetail.model_validate(session)
    detail.student_count = len(students)
    return detail


@router.get("/{session_id}/quiz", response_model=QuizDetail)
def get_session_quiz(
    session_id: uuid.UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> QuizDetail:
    session = session_service.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    if user.role == "teacher":
        if session.teacher_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not allowed to access this session",
            )
    else:
        stmt = select(SessionStudent).where(
            SessionStudent.session_id == session_id,
            SessionStudent.user_id == user.id,
        )
        student_entry = db.execute(stmt).scalar_one_or_none()
        if not student_entry:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a participant in this session",
            )

    return QuizDetail.model_validate(session.quiz)


@router.post("/{session_id}/start", response_model=SessionOut)
def start_session(
    session_id: uuid.UUID,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> SessionOut:
    session = session_service.start_session(db, teacher, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found or cannot be started",
        )
    return SessionOut.model_validate(session)


@router.post("/{session_id}/end", response_model=SessionOut)
def end_session(
    session_id: uuid.UUID,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> SessionOut:
    session = session_service.end_session(db, teacher, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found or cannot be ended",
        )
    return SessionOut.model_validate(session)


@router.get("/{session_id}/students", response_model=list[SessionStudentOut])
def get_session_students(
    session_id: uuid.UUID,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> list[SessionStudentOut]:
    session = session_service.get_session(db, session_id)
    if not session or session.teacher_id != teacher.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    students = session_service.get_session_students(db, session_id)
    result = []
    for student in students:
        out = SessionStudentOut.model_validate(student)
        out.email = student.user.email
        out.first_name = student.user.first_name
        out.last_name = student.user.last_name
        result.append(out)
    return result


@router.post("/join/{code}", response_model=SessionOut)
def join_session_by_code(
    code: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> SessionOut:
    session = session_service.get_session_by_code(db, code)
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

    session_service.join_session(db, session, user)

    # Broadcast student joined event (safe for sync contexts)
    try:
        asyncio.get_running_loop()
        asyncio.create_task(
            manager.broadcast(
                str(session.id),
                {
                    "type": "student_joined",
                    "data": {
                        "user_id": str(user.id),
                        "email": user.email,
                        "first_name": user.first_name,
                        "last_name": user.last_name,
                    },
                },
            )
        )
    except RuntimeError:
        pass

    return SessionOut.model_validate(session)


@router.websocket("/ws/{session_id}")
async def session_websocket(websocket: WebSocket, session_id: str):
    await manager.join(session_id, websocket)
    try:
        while True:
            # Keep connection alive, echo back for heartbeat
            data = await websocket.receive_text()
            try:
                message = json.loads(data)
                await manager.broadcast(
                    session_id,
                    {
                        "type": "ping",
                        "data": {"echo": message},
                    },
                )
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        manager.leave(session_id, websocket)
