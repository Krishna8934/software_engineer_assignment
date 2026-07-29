from fastapi import Depends, HTTPException, status, Security
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from sqlalchemy.orm import Session
from typing import Generator, List
from backend.app.core.config import settings
from backend.app.core.security import verify_password
from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.repositories.user_repository import UserRepository
from backend.app.schemas.token import TokenPayload
from backend.app.core.exceptions import AuthError, PermissionDeniedError
from backend.app.core.context import request_user_id

reusable_oauth2 = OAuth2PasswordBearer(
    tokenUrl=f"{settings.API_V1_STR}/auth/login"
)

user_repo = UserRepository()

def get_current_user(
    db: Session = Depends(get_db), 
    token: str = Depends(reusable_oauth2)
) -> User:
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        token_data = TokenPayload(**payload)
    except (JWTError, ValidationError) as e:
        raise AuthError(detail="Could not validate credentials")
        
    user = user_repo.get_by_id(db, user_id=int(token_data.sub))
    if not user:
        raise AuthError(detail="User not found")
    if not user.is_active:
        raise AuthError(detail="Inactive user")
        
    # Bind user ID to request contextvar for automatic audit logging
    request_user_id.set(user.id)
    
    return user

class RoleChecker:
    def __init__(self, allowed_roles: List[str]):
        self.allowed_roles = allowed_roles

    def __call__(self, current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in self.allowed_roles:
            raise PermissionDeniedError(
                detail=f"User role '{current_user.role}' is not authorized to perform this action. Required role(s): {', '.join(self.allowed_roles)}"
            )
        return current_user

# Common dependencies for endpoints
def get_active_user(current_user: User = Depends(get_current_user)) -> User:
    if not current_user.is_active:
        raise AuthError(detail="Inactive user")
    return current_user
