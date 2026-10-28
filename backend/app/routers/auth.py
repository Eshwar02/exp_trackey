from datetime import datetime, timezone
import secrets
import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User, RevokedToken
from ..schemas import UserCreate, UserLogin, UserOut, Token, TripUserIdUpdate
from ..auth import verify_password, get_password_hash, create_access_token, get_current_user, oauth2_scheme
from ..config import settings

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

_ID_WORDS = ["mango", "sunny", "cosmic", "panda", "happy", "turbo", "breezy", "kiwi", "rocket", "jazzy", "otter", "comet", "tiger", "peach"]


def _new_trip_user_id(db: Session) -> str:
    for _ in range(50):
        first, second = secrets.choice(_ID_WORDS), secrets.choice(_ID_WORDS)
        candidate = f"{first}{second}{secrets.randbelow(900) + 100}"
        if not db.query(User.id).filter(func.lower(User.trip_user_id) == candidate).first():
            return candidate
    raise HTTPException(status_code=503, detail="Could not generate a unique member ID. Try again.")

@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    # Check if username or email exists
    if db.query(User).filter(User.username == user_data.username).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already taken"
        )
    if db.query(User).filter(User.email == user_data.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    # Hash password & create user
    hashed_password = get_password_hash(user_data.password)
    given_name_parts = (user_data.given_name or user_data.username).strip().split()
    given_name = given_name_parts[0] if given_name_parts else "User"
    user = User(
        username=user_data.username,
        given_name=given_name,
        trip_user_id=_new_trip_user_id(db),
        email=user_data.email,
        hashed_password=hashed_password
    )
    db.add(user)
    for attempt in range(3):
        try:
            db.commit()
            break
        except IntegrityError:
            db.rollback()
            if db.query(User.id).filter(User.username == user_data.username).first():
                raise HTTPException(status_code=400, detail="Username already taken")
            if db.query(User.id).filter(User.email == user_data.email).first():
                raise HTTPException(status_code=400, detail="Email already registered")
            user.trip_user_id = _new_trip_user_id(db)
            db.add(user)
    else:
        raise HTTPException(status_code=503, detail="Could not create account. Please try again.")
    db.refresh(user)

    token = create_access_token(data={"sub": str(user.id), "username": user.username})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }

@router.post("/login", response_model=Token)
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == credentials.username).first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    token = create_access_token(data={"sub": str(user.id), "username": user.username})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }

@router.get("/me", response_model=UserOut)
def get_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/me/trip-user-id", response_model=UserOut)
def update_trip_user_id(data: TripUserIdUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    existing = db.query(User.id).filter(
        func.lower(User.trip_user_id) == data.trip_user_id,
        User.id != current_user.id,
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="That member ID is already in use")
    current_user.trip_user_id = data.trip_user_id
    db.commit()
    db.refresh(current_user)
    return current_user

@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(token: str = Depends(oauth2_scheme), current_user: User = Depends(get_current_user),
           db: Session = Depends(get_db)):
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    expires_at = datetime.fromtimestamp(payload["exp"], tz=timezone.utc)
    db.add(RevokedToken(jti=payload["jti"], expires_at=expires_at))
    db.commit()
