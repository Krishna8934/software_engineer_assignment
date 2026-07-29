from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime

# Department schemas
class DepartmentBase(BaseModel):
    name: str
    code: str
    budget: int = Field(default=0, ge=0)
    manager_id: Optional[int] = None

class DepartmentCreate(DepartmentBase):
    pass

class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    budget: Optional[int] = Field(default=None, ge=0)
    manager_id: Optional[int] = None

class DepartmentResponse(DepartmentBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# User schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: str = Field(default="EMPLOYEE", pattern="^(EMPLOYEE|MANAGER|ADMIN)$")
    department_id: Optional[int] = None
    is_active: bool = True

class UserCreate(UserBase):
    password: str = Field(..., min_length=6)

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    password: Optional[str] = Field(default=None, min_length=6)
    role: Optional[str] = Field(default=None, pattern="^(EMPLOYEE|MANAGER|ADMIN)$")
    department_id: Optional[int] = None
    is_active: Optional[bool] = None

class UserResponse(UserBase):
    id: int
    created_at: datetime
    updated_at: datetime
    department: Optional[DepartmentResponse] = None

    class Config:
        from_attributes = True
        
class UserBriefResponse(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    role: str

    class Config:
        from_attributes = True
