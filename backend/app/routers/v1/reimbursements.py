from fastapi import APIRouter, Depends, Request, Response, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.app.database import get_db
from backend.app.schemas.reimbursement import (
    ReimbursementCreate, 
    ReimbursementResponse, 
    ReimbursementStatusUpdate, 
    BulkApprovalRequest,
    CommentCreate,
    CommentResponse,
    ApprovalHistoryResponse
)
from backend.app.repositories.reimbursement_repository import ReimbursementRepository, CommentRepository
from backend.app.services.reimbursement_service import ReimbursementService
from backend.app.core.deps import get_current_user, RoleChecker
from backend.app.models.user import User
from backend.app.core.exceptions import NotFoundError, PermissionDeniedError

router = APIRouter()
reimbursement_repo = ReimbursementRepository()
comment_repo = CommentRepository()
reimbursement_service = ReimbursementService()

@router.post("/", response_model=ReimbursementResponse)
def submit_reimbursement(
    db: Session = Depends(get_db),
    *,
    obj_in: ReimbursementCreate,
    current_user: User = Depends(get_current_user)
):
    return reimbursement_service.submit_request(db, obj_in, user_id=current_user.id)

@router.get("/", response_model=List[ReimbursementResponse])
def get_reimbursement_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    scope: str = Query("all") # all, pending
):
    if current_user.role == "ADMIN":
        return reimbursement_repo.get_all_requests(db)
    elif current_user.role == "MANAGER":
        if scope == "pending":
            return reimbursement_repo.get_pending_requests(db, reviewer_dept_id=current_user.department_id)
        else:
            # Get all requests in department
            # Standard repo get_all or filter by dept
            query = db.query(ReimbursementRequest).join(User, ReimbursementRequest.submitter_id == User.id).filter(
                User.department_id == current_user.department_id,
                ReimbursementRequest.deleted_at.is_(None)
            )
            return query.all()
    else: # Employee
        return reimbursement_repo.get_user_requests(db, user_id=current_user.id)

@router.get("/export")
def export_user_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    csv_data = reimbursement_service.generate_csv_report(db, current_user.id)
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=reimbursements_{current_user.id}.csv"}
    )

@router.get("/{id}", response_model=ReimbursementResponse)
def get_reimbursement_details(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    request = reimbursement_repo.get_by_id_detailed(db, id)
    if not request:
        raise NotFoundError("Reimbursement request not found")
        
    # Check permissions
    if current_user.role == "EMPLOYEE" and request.submitter_id != current_user.id:
        raise PermissionDeniedError("You do not have access to view this request.")
    elif current_user.role == "MANAGER" and request.submitter.department_id != current_user.department_id:
        raise PermissionDeniedError("Managers can only view requests from their own department.")
        
    return request

@router.post("/{id}/review", response_model=ReimbursementResponse)
def review_reimbursement(
    id: int,
    obj_in: ReimbursementStatusUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["MANAGER", "ADMIN"]))
):
    ip_addr = request.client.host if request.client else "127.0.0.1"
    return reimbursement_service.review_request(db, id, obj_in, reviewer_id=current_user.id, ip_address=ip_addr)

@router.post("/bulk-approve", response_model=List[int])
def bulk_approve(
    obj_in: BulkApprovalRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["MANAGER", "ADMIN"]))
):
    ip_addr = request.client.host if request.client else "127.0.0.1"
    return reimbursement_service.bulk_approve(db, obj_in, reviewer_id=current_user.id, ip_address=ip_addr)

@router.post("/{id}/comments", response_model=CommentResponse)
def add_comment_to_request(
    id: int,
    obj_in: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    req = reimbursement_repo.get_by_id(db, id)
    if not req:
        raise NotFoundError("Reimbursement request not found")
        
    # Verify access
    if current_user.role == "EMPLOYEE" and req.submitter_id != current_user.id:
        raise PermissionDeniedError("You do not have access to this request.")
        
    return comment_repo.add_comment(db, "REIMBURSEMENT", id, current_user.id, obj_in.comment_text)

@router.get("/{id}/comments", response_model=List[CommentResponse])
def get_request_comments(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    req = reimbursement_repo.get_by_id(db, id)
    if not req:
        raise NotFoundError("Reimbursement request not found")
        
    # Verify access
    if current_user.role == "EMPLOYEE" and req.submitter_id != current_user.id:
        raise PermissionDeniedError("You do not have access to this request.")
        
    return comment_repo.get_comments(db, "REIMBURSEMENT", id)
