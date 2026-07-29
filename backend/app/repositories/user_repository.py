from sqlalchemy.orm import Session
from typing import List, Optional
from backend.app.models.user import User, Department
from backend.app.core.security import get_password_hash
from backend.app.core.audit import log_audit_event
from backend.app.schemas.user import UserCreate, UserUpdate, DepartmentCreate, DepartmentUpdate
import datetime

class UserRepository:
    def get_by_id(self, db: Session, user_id: int) -> Optional[User]:
        return db.query(User).filter(User.id == user_id, User.deleted_at.is_(None)).first()

    def get_by_email(self, db: Session, email: str) -> Optional[User]:
        return db.query(User).filter(
            User.email == email, 
            User.deleted_at.is_(None)
        ).first()

    def get_users(self, db: Session, skip: int = 0, limit: int = 100) -> List[User]:
        return db.query(User).filter(User.deleted_at.is_(None)).offset(skip).limit(limit).all()

    def create(self, db: Session, obj_in: UserCreate) -> User:
        db_user = User(
            email=obj_in.email,
            full_name=obj_in.full_name,
            hashed_password=get_password_hash(obj_in.password),
            role=obj_in.role,
            department_id=obj_in.department_id,
            is_active=obj_in.is_active
        )
        db.add(db_user)
        db.flush()
        log_audit_event(db, "INSERT", db_user, "User registered/created")
        db.commit()
        db.refresh(db_user)
        return db_user

    def update(self, db: Session, db_user: User, obj_in: UserUpdate, reason: str = None) -> User:
        update_data = obj_in.model_dump(exclude_unset=True)
        if "password" in update_data and update_data["password"]:
            update_data["hashed_password"] = get_password_hash(update_data["password"])
            del update_data["password"]
            
        for field, value in update_data.items():
            setattr(db_user, field, value)
            
        db.add(db_user)
        log_audit_event(db, "UPDATE", db_user, reason or "User updated profile")
        db.commit()
        db.refresh(db_user)
        return db_user

    def delete(self, db: Session, db_user: User, reason: str = None) -> User:
        db_user.soft_delete(db)
        log_audit_event(db, "SOFT_DELETE", db_user, reason or "User soft-deleted")
        return db_user

class DepartmentRepository:
    def get_by_id(self, db: Session, dept_id: int) -> Optional[Department]:
        return db.query(Department).filter(Department.id == dept_id, Department.deleted_at.is_(None)).first()

    def get_by_code(self, db: Session, code: str) -> Optional[Department]:
        return db.query(Department).filter(
            Department.code == code, 
            Department.deleted_at.is_(None)
        ).first()

    def get_departments(self, db: Session) -> List[Department]:
        return db.query(Department).filter(Department.deleted_at.is_(None)).all()

    def create(self, db: Session, obj_in: DepartmentCreate) -> Department:
        db_dept = Department(
            name=obj_in.name,
            code=obj_in.code,
            budget=obj_in.budget,
            manager_id=obj_in.manager_id
        )
        db.add(db_dept)
        db.flush()
        log_audit_event(db, "INSERT", db_dept, "Department created")
        db.commit()
        db.refresh(db_dept)
        return db_dept

    def update(self, db: Session, db_dept: Department, obj_in: DepartmentUpdate, reason: str = None) -> Department:
        update_data = obj_in.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_dept, field, value)
        db.add(db_dept)
        log_audit_event(db, "UPDATE", db_dept, reason or "Department updated configuration")
        db.commit()
        db.refresh(db_dept)
        return db_dept

    def delete(self, db: Session, db_dept: Department, reason: str = None) -> Department:
        db_dept.soft_delete(db)
        log_audit_event(db, "SOFT_DELETE", db_dept, reason or "Department soft-deleted")
        return db_dept
