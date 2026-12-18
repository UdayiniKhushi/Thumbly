
from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlmodel import Session, select

from config import JWT_SECRET_KEY, DEMO_EMAIL, DEMO_PASSWORD
from database import engine, get_session
from models import User

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24

password_hash = PasswordHash.recommended()
bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    return password_hash.verify(password, hashed_password)


def seed_demo_user():
    if not JWT_SECRET_KEY:
        raise RuntimeError(
            "JWT_SECRET_KEY is missing. Add it to backend/.env."
        )

    with Session(engine) as session:
        existing_user = session.exec(
            select(User).where(User.email == DEMO_EMAIL.lower())
        ).first()

        if existing_user:
            return

        demo_user = User(
            email=DEMO_EMAIL.lower(),
            hashed_password=hash_password(DEMO_PASSWORD),
            is_demo=True,
        )

        session.add(demo_user)
        session.commit()


def authenticate_user(
    session: Session,
    email: str,
    password: str,
):
    user = session.exec(
        select(User).where(User.email == email.lower())
    ).first()

    if not user or not verify_password(password, user.hashed_password):
        return None

    return user


def create_access_token(user_id: str) -> str:
    if not JWT_SECRET_KEY:
        raise RuntimeError("JWT_SECRET_KEY is not configured.")

    expires_at = datetime.now(timezone.utc) + timedelta(
        hours=ACCESS_TOKEN_EXPIRE_HOURS
    )

    payload = {
        "sub": user_id,
        "exp": expires_at,
    }

    return jwt.encode(
        payload,
        JWT_SECRET_KEY,
        algorithm=ALGORITHM,
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    session: Session = Depends(get_session),
):
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired login session. Please log in again.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if credentials is None:
        raise unauthorized

    try:
        payload = jwt.decode(
            credentials.credentials,
            JWT_SECRET_KEY,
            algorithms=[ALGORITHM],
        )

        user_id = payload.get("sub")

        if not user_id:
            raise unauthorized

    except jwt.InvalidTokenError:
        raise unauthorized

    user = session.get(User, user_id)

    if not user:
        raise unauthorized

    return user
