from __future__ import annotations

from typing import Generator

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import SessionLocal
from app.models.users import User

SECRET_KEY = settings.JWT_SECRET
ALGORITHM = settings.JWT_ALG

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def _credentials_exc() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Não autenticado",
        headers={"WWW-Authenticate": "Bearer"},
    )

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """
    Lê o token Bearer, decodifica o JWT e retorna o usuário autenticado.
    401 se inválido/expirado; 404 se usuário não existir.
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        sub = payload.get("sub")
        if sub is None:
            raise _credentials_exc()
        try:
            user_id = int(sub)
        except (TypeError, ValueError):
            raise _credentials_exc()
    except JWTError:
        raise _credentials_exc()

    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    return user

def get_current_active_user(
    current_user: User = Depends(get_current_user),
) -> User:
    if not getattr(current_user, "is_active", True):
        raise HTTPException(status_code=403, detail="Usuário inativo")
    return current_user
