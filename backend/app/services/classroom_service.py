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
from app.schemas.classroom import StudentAccountWithCredentials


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
    created: list[tuple[StudentAccount, str]] = []
    used_logins: set[str] = set()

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
        while login in used_logins or _login_exists(db, login):
            login = f"{base_login}{counter}"
            counter += 1

        password = generate_password()
        password_hash = get_password_hash(password)
        student_user = _create_student_user(
            db=db,
            login=login,
            password_hash=password_hash,
            first_name=data["first_name"],
            last_name=data["last_name"],
        )

        account = StudentAccount(
            classroom_id=classroom.id,
            user_id=student_user.id,
            login=login,
            password_hash=password_hash,
            first_name=data["first_name"],
            last_name=data["last_name"],
            middle_name=data.get("middle_name"),
        )
        db.add(account)
        created.append((account, password))
        used_logins.add(login)

    db.commit()

    # Refresh and return with plain passwords
    result = []
    for account, password in created:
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
    account = db.execute(stmt).scalar_one_or_none()
    if account:
        ensure_student_user(db, account)
    return account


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


def get_student_account(
    db: Session,
    classroom_id: uuid.UUID,
    student_id: uuid.UUID,
) -> StudentAccount | None:
    stmt = select(StudentAccount).where(
        StudentAccount.id == student_id,
        StudentAccount.classroom_id == classroom_id,
    )
    return db.execute(stmt).scalar_one_or_none()


def update_student_account(
    db: Session,
    student: StudentAccount,
    *,
    first_name: str,
    last_name: str,
    middle_name: str | None,
    is_active: bool,
) -> StudentAccount:
    student.first_name = first_name
    student.last_name = last_name
    student.middle_name = middle_name
    student.is_active = is_active

    user = ensure_student_user(db, student)
    user.first_name = first_name
    user.last_name = last_name
    user.is_active = is_active

    db.add(user)
    db.add(student)
    db.commit()
    db.refresh(student)
    return student


def delete_student_account(
    db: Session,
    student: StudentAccount,
) -> None:
    user = db.get(User, student.user_id) if student.user_id else None
    db.delete(student)
    if user:
        db.delete(user)
    db.commit()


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


def ensure_student_user(db: Session, account: StudentAccount) -> User:
    if account.user_id:
        user = db.get(User, account.user_id)
        if user:
            return user

    user = _create_student_user(
        db=db,
        login=account.login,
        password_hash=account.password_hash,
        first_name=account.first_name,
        last_name=account.last_name,
    )
    account.user_id = user.id
    db.add(account)
    db.commit()
    db.refresh(account)
    return user


def _login_exists(db: Session, login: str) -> bool:
    stmt = select(StudentAccount.id).where(StudentAccount.login == login)
    return db.execute(stmt).scalar_one_or_none() is not None


def _student_email_exists(db: Session, email: str) -> bool:
    stmt = select(User.id).where(User.email == email)
    return db.execute(stmt).scalar_one_or_none() is not None


def _build_student_email(login: str) -> str:
    return f"{login}@student.local"


def _create_student_user(
    db: Session,
    login: str,
    password_hash: str,
    first_name: str,
    last_name: str,
) -> User:
    base_email = _build_student_email(login)
    email = base_email
    counter = 1
    while _student_email_exists(db, email):
        email = f"{login}{counter}@student.local"
        counter += 1

    user = User(
        email=email,
        password_hash=password_hash,
        role="student",
        first_name=first_name,
        last_name=last_name,
        is_active=True,
    )
    db.add(user)
    db.flush()
    return user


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
