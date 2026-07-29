from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.schemas.user import UserCreate, UserResponse
from backend.app.schemas.token import Token
from backend.app.repositories.user_repository import UserRepository
from backend.app.core.security import verify_password, create_access_token
from backend.app.core.deps import get_current_user
from backend.app.core.exceptions import AuthError, ValidationError

router = APIRouter()
user_repo = UserRepository()

@router.post("/register", response_model=UserResponse)
def register(db: Session = Depends(get_db), *, obj_in: UserCreate):
    existing = user_repo.get_by_email(db, email=obj_in.email)
    if existing:
        raise ValidationError(detail="Email already registered")
    return user_repo.create(db, obj_in=obj_in)

@router.post("/login", response_model=Token)
def login(
    db: Session = Depends(get_db), 
    form_data: OAuth2PasswordRequestForm = Depends()
):
    user = user_repo.get_by_email(db, email=form_data.username)
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise AuthError(detail="Incorrect email or password")
        
    access_token = create_access_token(subject=user.id)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user.role,
        "user_id": user.id
    }

# Also support JSON logins for client apps (handy for custom frontends)
from pydantic import BaseModel, EmailStr

class JsonLoginRequest(BaseModel):
    email: EmailStr
    password: str

@router.post("/login-json", response_model=Token)
def login_json(
    data: JsonLoginRequest,
    db: Session = Depends(get_db)
):
    user = user_repo.get_by_email(db, email=data.email)
    if not user or not verify_password(data.password, user.hashed_password):
        raise AuthError(detail="Incorrect email or password")
        
    access_token = create_access_token(subject=user.id)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user.role,
        "user_id": user.id
    }

@router.get("/me", response_model=UserResponse)
def read_me(current_user: UserResponse = Depends(get_current_user)):
    return current_user
