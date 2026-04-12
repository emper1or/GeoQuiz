"""Classroom and student account service."""

from __future__ import annotations

import re
import secrets
import string
import uuid

from sqlalchemy import func as sa_func
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.security import get_password_hash
from app.models.classroom import Classroom, StudentAccount
from app.models.user import User


def generate_login(
    first_name: str, last_name: str, middle_name: str | None = None
) -> str:
    """Generate login from name: e.g. 'ivan.ivanov' or 'maria.petrova2'."""
    first = _transliterate(first_name).lower().strip()
    last = _transliterate(last_name).lower().strip()
    middle = _transliterate(middle_name).lower().strip() if middle_name else ""

    # Build login: first.last
    login = f"{first}.{last}"
    # Remove special chars except dots
    login = re.sub(r"[^a-z0-9.]", "", login)
    return login[:50]


def generate_password() -> str:
    """Generate random 8-character password."""
    chars = string.ascii_lowercase + string.digits
    return "".join(secrets.choice(chars) for _ in range(8))


def create_classroom(
    db: Session,
    teacher: User,
    name: str,
    description: str | None = None,
) -> Classroom:
    classroom = Classroom(
        teacher_id=teacher.id,
        name=name,
        description=description,
    )
    db.add(classroom)
    db.commit()
    db.refresh(classroom)
    return classroom


def get_classroom(
    db: Session,
    classroom_id: uuid.UUID,
    teacher_id: uuid.UUID,
) -> Classroom | None:
    stmt = (
        select(Classroom)
        .options(joinedload(Classroom.students))
        .where(Classroom.id == classroom_id, Classroom.teacher_id == teacher_id)
    )
    return db.execute(stmt).unique().scalar_one_or_none()


def list_teacher_classrooms(
    db: Session,
    teacher: User,
) -> list[Classroom]:
    stmt = (
        select(
            Classroom,
            sa_func.count(StudentAccount.id).label("student_count"),
        )
        .outerjoin(StudentAccount, Classroom.id == StudentAccount.classroom_id)
        .where(Classroom.teacher_id == teacher.id)
        .group_by(Classroom.id)
        .order_by(Classroom.created_at.desc())
    )
    rows = db.execute(stmt).all()
    return [row[0] for row in rows]


def update_classroom(
    db: Session,
    classroom: Classroom,
    name: str | None = None,
    description: str | None = None,
) -> Classroom:
    if name is not None:
        classroom.name = name
    if description is not None:
        classroom.description = description
    db.add(classroom)
    db.commit()
    db.refresh(classroom)
    return classroom


def delete_classroom(
    db: Session,
    classroom: Classroom,
) -> None:
    db.delete(classroom)
    db.commit()


def create_student_accounts(
    db: Session,
    classroom: Classroom,
    students_data: list[dict],
) -> list[StudentAccountWithCredentials]:
    """
    Create multiple student accounts.
    students_data: list of {"first_name": str, "last_name": str, "middle_name": str|None}
    Returns list of accounts with plain-text passwords (only shown once).
    """
    created = []

    for data in students_data:
        # Generate login and password
        base_login = generate_login(
            data["first_name"],
            data["last_name"],
            data.get("middle_name"),
        )

        # Ensure unique login
        login = base_login
        counter = 1
        while _login_exists(db, login):
            login = f"{base_login}{counter}"
            counter += 1

        password = generate_password()
        password_hash = get_password_hash(password)

        account = StudentAccount(
            classroom_id=classroom.id,
            login=login,
            password_hash=password_hash,
            first_name=data["first_name"],
            last_name=data["last_name"],
            middle_name=data.get("middle_name"),
        )
        db.add(account)
        created.append(account)

    db.commit()

    # Refresh and return with plain passwords
    result = []
    for account in created:
        db.refresh(account)
        result.append(
            StudentAccountWithCredentials(
                id=account.id,
                classroom_id=account.classroom_id,
                login=account.login,
                password=password,  # Return plain password for display
                first_name=account.first_name,
                last_name=account.last_name,
                middle_name=account.middle_name,
                is_active=account.is_active,
                created_at=account.created_at,
            )
        )

    return result


def get_student_by_login(
    db: Session,
    login: str,
) -> StudentAccount | None:
    stmt = select(StudentAccount).where(StudentAccount.login == login)
    return db.execute(stmt).scalar_one_or_none()


def get_student_accounts(
    db: Session,
    classroom_id: uuid.UUID,
) -> list[StudentAccount]:
    stmt = (
        select(StudentAccount)
        .where(StudentAccount.classroom_id == classroom_id)
        .order_by(StudentAccount.last_name, StudentAccount.first_name)
    )
    return list(db.execute(stmt).scalars().all())


def deactivate_student(
    db: Session,
    student_id: uuid.UUID,
) -> StudentAccount | None:
    stmt = select(StudentAccount).where(StudentAccount.id == student_id)
    student = db.execute(stmt).scalar_one_or_none()
    if student:
        student.is_active = False
        db.add(student)
        db.commit()
        db.refresh(student)
    return student


def _login_exists(db: Session, login: str) -> bool:
    stmt = select(StudentAccount.id).where(StudentAccount.login == login)
    return db.execute(stmt).scalar_one_or_none() is not None


# Transliteration map for Russian characters
_TRANSLIT_MAP = {
    "а": "a",
    "б": "b",
    "в": "v",
    "г": "g",
    "д": "d",
    "е": "e",
    "ё": "yo",
    "ж": "zh",
    "з": "z",
    "и": "i",
    "й": "y",
    "к": "k",
    "л": "l",
    "м": "m",
    "н": "n",
    "о": "o",
    "п": "p",
    "р": "r",
    "с": "s",
    "т": "t",
    "у": "u",
    "ф": "f",
    "х": "kh",
    "ц": "ts",
    "ч": "ch",
    "ш": "sh",
    "щ": "shch",
    "ъ": "",
    "ы": "y",
    "ь": "",
    "э": "e",
    "ю": "yu",
    "я": "ya",
}


def _transliterate(text: str) -> str:
    """Convert Russian text to Latin."""
    result = []
    for char in text.lower():
        result.append(_TRANSLIT_MAP.get(char, char))
    return "".join(result)
