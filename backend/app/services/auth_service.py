import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import (
    create_access_token,
    create_refresh_token,
    get_password_hash,
    verify_password,
)
from app.models.user import User
from app.schemas.user import TokenPair, UserLogin, UserRegister


def get_user_by_email(db: Session, email: str) -> User | None:
    return db.scalars(select(User).where(User.email == email)).first()


def create_user(db: Session, data: UserRegister) -> User:
    user = User(
        email=data.email.lower(),
        password_hash=get_password_hash(data.password),
        role=data.role,
        first_name=data.first_name,
        last_name=data.last_name,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate(db: Session, data: UserLogin) -> User | None:
    user = get_user_by_email(db, data.email.lower())
    if not user or not user.is_active:
        return None
    if not verify_password(data.password, user.password_hash):
        return None
    return user


def tokens_for_user(user: User) -> TokenPair:
    sub = str(user.id)
    return TokenPair(
        access_token=create_access_token(sub),
        refresh_token=create_refresh_token(sub),
    )


def refresh_tokens(db: Session, refresh_token: str) -> TokenPair | None:
    from app.core.security import decode_token_safe

    payload = decode_token_safe(refresh_token)
    if not payload or payload.get("type") != "refresh":
        return None
    sub = payload.get("sub")
    if not sub:
        return None
    try:
        user_id = uuid.UUID(str(sub))
    except ValueError:
        return None
    user = db.get(User, user_id)
    if not user or not user.is_active:
        return None
    return tokens_for_user(user)
