from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.app.database import get_db
from backend.app.schemas.user import UserResponse, UserUpdate, DepartmentResponse, DepartmentCreate, DepartmentUpdate
from backend.app.schemas.expense import CurrencyResponse, CurrencyCreate, ExchangeRateResponse, ExchangeRateCreate
from backend.app.schemas.reimbursement import AuditLogResponse, AuditLogSearchResponse
from backend.app.repositories.user_repository import UserRepository, DepartmentRepository
from backend.app.repositories.expense_repository import CurrencyRepository, ExpenseRepository
from backend.app.repositories.reimbursement_repository import AuditRepository
from backend.app.services.reimbursement_service import ReimbursementService
from backend.app.core.deps import RoleChecker, get_current_user
from backend.app.models.user import User
from backend.app.core.exceptions import NotFoundError, PermissionDeniedError

router = APIRouter()

user_repo = UserRepository()
dept_repo = DepartmentRepository()
currency_repo = CurrencyRepository()
audit_repo = AuditRepository()
reimbursement_service = ReimbursementService()

# --- User Management ---
@router.get("/users", response_model=List[UserResponse])
def get_all_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["ADMIN"]))
):
    return user_repo.get_users(db)

@router.put("/users/{id}", response_model=UserResponse)
def update_user(
    id: int,
    obj_in: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["ADMIN"]))
):
    user = user_repo.get_by_id(db, id)
    if not user:
        raise NotFoundError("User not found")
    return user_repo.update(db, user, obj_in, reason="Admin modified user record")

@router.delete("/users/{id}", response_model=UserResponse)
def delete_user(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["ADMIN"]))
):
    user = user_repo.get_by_id(db, id)
    if not user:
        raise NotFoundError("User not found")
    return user_repo.delete(db, user, reason="Admin soft-deleted user")

# --- Department Management ---
@router.get("/departments", response_model=List[DepartmentResponse])
def get_departments(
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["ADMIN"]))
):
    return dept_repo.get_departments(db)

@router.post("/departments", response_model=DepartmentResponse)
def create_department(
    obj_in: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["ADMIN"]))
):
    return dept_repo.create(db, obj_in)

@router.put("/departments/{id}", response_model=DepartmentResponse)
def update_department(
    id: int,
    obj_in: DepartmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["ADMIN"]))
):
    dept = dept_repo.get_by_id(db, id)
    if not dept:
        raise NotFoundError("Department not found")
    return dept_repo.update(db, dept, obj_in, reason="Admin modified department")

@router.delete("/departments/{id}", response_model=DepartmentResponse)
def delete_department(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["ADMIN"]))
):
    dept = dept_repo.get_by_id(db, id)
    if not dept:
        raise NotFoundError("Department not found")
    return dept_repo.delete(db, dept, reason="Admin soft-deleted department")

# --- Currencies & Rates ---
@router.get("/currencies", response_model=List[CurrencyResponse])
def get_currencies(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return currency_repo.get_currencies(db)

@router.post("/currencies", response_model=CurrencyResponse)
def create_currency(
    obj_in: CurrencyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["ADMIN"]))
):
    return currency_repo.create(db, obj_in)

@router.get("/exchange-rates", response_model=List[ExchangeRateResponse])
def get_exchange_rates(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return currency_repo.get_all_exchange_rates(db)

@router.post("/exchange-rates", response_model=ExchangeRateResponse)
def create_exchange_rate(
    obj_in: ExchangeRateCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["ADMIN"]))
):
    return currency_repo.create_exchange_rate(db, obj_in)

# --- Audit Logs ---
@router.get("/audit-logs", response_model=AuditLogSearchResponse)
def get_system_audit_logs(
    db: Session = Depends(get_db),
    action: Optional[str] = Query(None),
    table_name: Optional[str] = Query(None),
    user_id: Optional[int] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1),
    current_user: User = Depends(RoleChecker(["ADMIN"]))
):
    logs, total = audit_repo.search_logs(
        db, action=action, table_name=table_name, user_id=user_id, skip=skip, limit=limit
    )
    return {
        "items": logs,
        "total": total
    }

# --- Analytics ---
@router.get("/analytics")
def get_company_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["ADMIN"]))
):
    return reimbursement_service.get_analytics(db)

@router.get("/department-stats", response_model=List[dict])
def get_dept_spending_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["ADMIN", "MANAGER"]:
        raise PermissionDeniedError("Access denied")
    
    dept_id = current_user.department_id if current_user.role == "MANAGER" else None
    return reimbursement_service.get_department_statistics(db, department_id=dept_id)
