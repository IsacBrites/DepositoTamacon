from sqlalchemy.orm import Session
from sqlalchemy import select
from app.models.users import User
from app.core.security import get_password_hash, verify_password

def get_by_email(db: Session, email: str) -> User | None:
    return db.execute(select(User).where(User.email == email)).scalar_one_or_none()

def create_user(db: Session, name: str, email: str, password: str) -> User:
    exists = get_by_email(db, email)
    if exists:
        raise ValueError("email_already_registered")
    user = User(
        name=name,
        email=email,
        password_hash=get_password_hash(password),
        is_active=True
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

def authenticate(db: Session, email: str, password: str) -> User | None:
    user = get_by_email(db, email)
    if not user:
        return None
    if not verify_password(password, user.password_hash):
        return None
    if not user.is_active:
        return None
    return user
