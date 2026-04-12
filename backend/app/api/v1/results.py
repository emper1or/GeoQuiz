import csv
import io
import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_teacher
from app.models.user import User
from app.schemas.result import SessionResults
from app.services import result_service

router = APIRouter()


@router.get("/sessions/{session_id}/results", response_model=SessionResults)
def get_session_results(
    session_id: uuid.UUID,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> SessionResults:
    # Verify session belongs to teacher
    from app.models.session import Session

    session = db.get(Session, session_id)
    if not session or session.teacher_id != teacher.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    results = result_service.get_session_results(db, session_id)
    if not results:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )
    return results


@router.get("/sessions/{session_id}/results/export")
def export_session_results_csv(
    session_id: uuid.UUID,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> Response:
    # Verify session belongs to teacher
    from app.models.session import Session

    session = db.get(Session, session_id)
    if not session or session.teacher_id != teacher.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    results = result_service.get_session_results(db, session_id)
    if not results:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    # Generate CSV
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Student Email",
            "Student Name",
            "Object Name",
            "Latitude",
            "Longitude",
            "Distance (km)",
            "Correct",
            "Submitted At",
        ]
    )

    for answer in results.answers:
        writer.writerow(
            [
                answer.student_email,
                answer.student_name,
                answer.object_name,
                answer.latitude,
                answer.longitude,
                answer.distance_km,
                "Yes" if answer.is_correct else "No",
                answer.submitted_at.isoformat(),
            ]
        )

    output.seek(0)
    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=session_{session_id}_results.csv"
        },
    )
