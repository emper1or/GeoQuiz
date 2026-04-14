"""Classroom and student management API (Sprint 2)."""

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func as sa_func
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_teacher
from app.core.security import (
    create_access_token,
    create_refresh_token,
    get_password_hash,
    verify_password,
)
from app.models.classroom import Classroom, StudentAccount
from app.models.user import User
from app.schemas.classroom import (
    ClassroomCreate,
    ClassroomDetail,
    ClassroomOut,
    StudentAccountOut,
    StudentAccountUpdate,
    StudentAccountWithCredentials,
    StudentLoginRequest,
    StudentLoginResponse,
)
from app.services import classroom_service

router = APIRouter(prefix="/classrooms", tags=["classrooms"])


# --- Classroom CRUD ---


@router.post("", response_model=ClassroomDetail, status_code=status.HTTP_201_CREATED)
def create_classroom(
    data: ClassroomCreate,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> ClassroomDetail:
    classroom = classroom_service.create_classroom(
        db, teacher, data.name, data.description
    )
    return ClassroomDetail.model_validate(classroom)


@router.get("", response_model=list[ClassroomOut])
def list_classrooms(
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> list[ClassroomOut]:
    classrooms = classroom_service.list_teacher_classrooms(db, teacher)
    result: list[ClassroomOut] = []
    for c in classrooms:
        stmt = select(sa_func.count(StudentAccount.id)).where(
            StudentAccount.classroom_id == c.id
        )
        result.append(
            ClassroomOut(
                id=c.id,
                teacher_id=c.teacher_id,
                name=c.name,
                description=c.description,
                student_count=db.execute(stmt).scalar() or 0,
                created_at=c.created_at,
            )
        )
    return result


@router.get("/{classroom_id}", response_model=ClassroomDetail)
def get_classroom(
    classroom_id: uuid.UUID,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> ClassroomDetail:
    classroom = classroom_service.get_classroom(db, classroom_id, teacher.id)
    if not classroom:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Classroom not found",
        )
    return ClassroomDetail.model_validate(classroom)


@router.put("/{classroom_id}", response_model=ClassroomDetail)
def update_classroom(
    classroom_id: uuid.UUID,
    data: ClassroomCreate,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> ClassroomDetail:
    classroom = classroom_service.get_classroom(db, classroom_id, teacher.id)
    if not classroom:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Classroom not found",
        )
    classroom = classroom_service.update_classroom(
        db, classroom, data.name, data.description
    )
    return ClassroomDetail.model_validate(classroom)


@router.delete("/{classroom_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_classroom(
    classroom_id: uuid.UUID,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> None:
    classroom = classroom_service.get_classroom(db, classroom_id, teacher.id)
    if not classroom:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Classroom not found",
        )
    classroom_service.delete_classroom(db, classroom)


# --- Student Accounts ---


@router.post(
    "/{classroom_id}/students/bulk",
    response_model=list[StudentAccountWithCredentials],
    status_code=status.HTTP_201_CREATED,
)
def create_student_accounts(
    classroom_id: uuid.UUID,
    students_data: list[dict],
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> list[StudentAccountWithCredentials]:
    classroom = classroom_service.get_classroom(db, classroom_id, teacher.id)
    if not classroom:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Classroom not found",
        )

    for student in students_data:
        if "first_name" not in student or "last_name" not in student:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Each student must have first_name and last_name",
            )

    return classroom_service.create_student_accounts(db, classroom, students_data)


@router.get("/{classroom_id}/students", response_model=list[StudentAccountOut])
def list_students(
    classroom_id: uuid.UUID,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> list[StudentAccountOut]:
    classroom = classroom_service.get_classroom(db, classroom_id, teacher.id)
    if not classroom:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Classroom not found",
        )

    students = classroom_service.get_student_accounts(db, classroom_id)
    return [StudentAccountOut.model_validate(s) for s in students]


@router.put("/{classroom_id}/students/{student_id}", response_model=StudentAccountOut)
def update_student(
    classroom_id: uuid.UUID,
    student_id: uuid.UUID,
    data: StudentAccountUpdate,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> StudentAccountOut:
    classroom = classroom_service.get_classroom(db, classroom_id, teacher.id)
    if not classroom:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Classroom not found",
        )

    student = classroom_service.get_student_account(db, classroom_id, student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student account not found",
        )

    student = classroom_service.update_student_account(
        db,
        student,
        first_name=data.first_name,
        last_name=data.last_name,
        middle_name=data.middle_name,
        is_active=data.is_active,
    )
    return StudentAccountOut.model_validate(student)


@router.delete(
    "/{classroom_id}/students/{student_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_student(
    classroom_id: uuid.UUID,
    student_id: uuid.UUID,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> None:
    classroom = classroom_service.get_classroom(db, classroom_id, teacher.id)
    if not classroom:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Classroom not found",
        )

    student = classroom_service.get_student_account(db, classroom_id, student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student account not found",
        )

    classroom_service.delete_student_account(db, student)


@router.post(
    "/{classroom_id}/students/regenerate/{student_id}",
    response_model=StudentAccountWithCredentials,
)
def regenerate_student_password(
    classroom_id: uuid.UUID,
    student_id: uuid.UUID,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_teacher),
) -> StudentAccountWithCredentials:
    """Regenerate password for a student account."""
    classroom = classroom_service.get_classroom(db, classroom_id, teacher.id)
    if not classroom:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Classroom not found",
        )

    stmt = select(StudentAccount).where(
        StudentAccount.id == student_id,
        StudentAccount.classroom_id == classroom_id,
    )
    student = db.execute(stmt).scalar_one_or_none()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student account not found",
        )

    new_password = classroom_service.generate_password()
    student.password_hash = get_password_hash(new_password)
    student_user = classroom_service.ensure_student_user(db, student)
    student_user.password_hash = student.password_hash
    db.add(student_user)
    db.add(student)
    db.commit()
    db.refresh(student)

    return StudentAccountWithCredentials(
        id=student.id,
        classroom_id=student.classroom_id,
        login=student.login,
        password=new_password,
        first_name=student.first_name,
        last_name=student.last_name,
        middle_name=student.middle_name,
        is_active=student.is_active,
        created_at=student.created_at,
    )


# --- Student Login ---


@router.post("/login", response_model=StudentLoginResponse)
def student_login(
    data: StudentLoginRequest,
    db: Session = Depends(get_db),
) -> StudentLoginResponse:
    """Authenticate student with login/password."""
    student = classroom_service.get_student_by_login(db, data.login)
    if not student or not student.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid login or password",
        )

    if not verify_password(data.password, student.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid login or password",
        )

    student_user = classroom_service.ensure_student_user(db, student)
    classroom = db.get(Classroom, student.classroom_id)

    access_token = create_access_token(str(student_user.id))
    refresh_token = create_refresh_token(str(student_user.id))

    return StudentLoginResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        student_id=student.id,
        first_name=student.first_name,
        last_name=student.last_name,
        classroom_id=student.classroom_id,
        classroom_name=classroom.name if classroom else "",
    )
