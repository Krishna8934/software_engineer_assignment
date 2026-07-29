from fastapi import APIRouter, Depends, UploadFile, File, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date
import uuid
import os
import shutil
from backend.app.database import get_db
from backend.app.schemas.expense import ExpenseCreate, ExpenseUpdate, ExpenseResponse, CategoryResponse, ReceiptResponse, ExpenseSearchResponse
from backend.app.repositories.expense_repository import ExpenseRepository, CategoryRepository, ReceiptRepository
from backend.app.services.expense_service import ExpenseService
from backend.app.services.ocr_service import OCRService
from backend.app.core.deps import get_current_user
from backend.app.models.user import User
from backend.app.core.config import settings
from backend.app.core.exceptions import ValidationError, NotFoundError

router = APIRouter()
expense_repo = ExpenseRepository()
category_repo = CategoryRepository()
receipt_repo = ReceiptRepository()
expense_service = ExpenseService()

@router.get("/categories", response_model=List[CategoryResponse])
def get_categories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return category_repo.get_categories(db)

@router.post("/upload-receipt", response_model=ReceiptResponse)
async def upload_receipt(
    db: Session = Depends(get_db),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    # Validate MIME types
    allowed_types = ["image/png", "image/jpeg", "image/jpg", "application/pdf"]
    if file.content_type not in allowed_types:
        raise ValidationError(detail=f"Invalid file type: {file.content_type}. Only PNG, JPEG, and PDF are supported.")
        
    # Validate File Size
    # We can inspect the file content length or read in chunks
    # Let's read in chunks to measure size safely
    temp_path = os.path.join(settings.UPLOAD_DIR, f"temp_{uuid.uuid4().hex}")
    size = 0
    with open(temp_path, "wb") as buffer:
        while True:
            chunk = await file.read(1024 * 1024) # read 1MB at a time
            if not chunk:
                break
            size += len(chunk)
            if size > settings.MAX_FILE_SIZE_MB * 1024 * 1024:
                os.remove(temp_path)
                raise ValidationError(detail=f"File exceeds maximum size limit of {settings.MAX_FILE_SIZE_MB}MB.")
            buffer.write(chunk)

    # Secure file rename
    unique_filename = f"{uuid.uuid4().hex}_{file.filename}"
    final_path = os.path.join(settings.UPLOAD_DIR, unique_filename)
    shutil.move(temp_path, final_path)

    # Run simulated OCR extraction
    ocr_result = OCRService.extract_receipt_data(file.filename)

    # Record in DB
    receipt_record = receipt_repo.create(
        db, 
        filename=file.filename, 
        file_path=final_path, 
        size=size, 
        mime=file.content_type, 
        ocr_data=ocr_result
    )
    return receipt_record

@router.post("/", response_model=ExpenseResponse)
def create_expense(
    db: Session = Depends(get_db),
    *,
    obj_in: ExpenseCreate,
    current_user: User = Depends(get_current_user)
):
    return expense_service.create_expense(db, obj_in, user_id=current_user.id)

@router.get("/", response_model=ExpenseSearchResponse)
def search_expenses(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    search_query: Optional[str] = Query(None),
    category_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    department_id: Optional[int] = Query(None),
    employee_id: Optional[int] = Query(None),
    currency_code: Optional[str] = Query(None),
    min_amount: Optional[float] = Query(None),
    max_amount: Optional[float] = Query(None),
    sort_by: str = Query("expense_date"),
    sort_order: str = Query("desc"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1)
):
    # Non-admins and non-managers can only view their own expenses
    scoped_employee_id = employee_id
    if current_user.role not in ["ADMIN", "MANAGER"]:
        scoped_employee_id = current_user.id
    
    # Managers can view their own department's expenses
    scoped_dept_id = department_id
    if current_user.role == "MANAGER":
        # Unless they specify another target filter, restrict them to their department
        if not department_id:
            scoped_dept_id = current_user.department_id

    items, total = expense_repo.search_expenses(
        db,
        search_query=search_query,
        category_id=category_id,
        status=status,
        start_date=start_date,
        end_date=end_date,
        department_id=scoped_dept_id,
        employee_id=scoped_employee_id,
        currency_code=currency_code,
        min_amount=min_amount,
        max_amount=max_amount,
        sort_by=sort_by,
        sort_order=sort_order,
        skip=skip,
        limit=limit
    )
    return {
        "items": items,
        "total": total
    }

@router.get("/{id}", response_model=ExpenseResponse)
def get_expense(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    expense = expense_repo.get_by_id(db, id)
    if not expense:
        raise NotFoundError("Expense not found")
        
    # Check permissions
    if current_user.role not in ["ADMIN", "MANAGER"] and expense.created_by != current_user.id:
        raise ValidationError("Unauthorized access to expense record")
        
    return expense

@router.put("/{id}", response_model=ExpenseResponse)
def update_expense(
    id: int,
    obj_in: ExpenseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return expense_service.update_expense(db, id, obj_in, user_id=current_user.id)

@router.delete("/{id}", response_model=ExpenseResponse)
def delete_expense(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return expense_service.delete_expense(db, id, user_id=current_user.id)
