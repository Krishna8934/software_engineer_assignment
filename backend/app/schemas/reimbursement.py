from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from backend.app.schemas.expense import ExpenseResponse
from backend.app.schemas.user import UserBriefResponse

# Comment DTOs
class CommentCreate(BaseModel):
    comment_text: str = Field(..., min_length=1)

class CommentResponse(BaseModel):
    id: int
    entity_type: str
    entity_id: int
    user_id: int
    comment_text: str
    created_at: datetime
    user: Optional[UserBriefResponse] = None

    class Config:
        from_attributes = True

# Notification DTOs
class NotificationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    is_read: bool
    notification_type: str
    created_at: datetime

    class Config:
        from_attributes = True

# Approval History DTOs
class ApprovalHistoryResponse(BaseModel):
    id: int
    request_id: int
    reviewer_id: int
    action: str
    comment: Optional[str] = None
    ip_address: Optional[str] = None
    created_at: datetime
    reviewer: Optional[UserBriefResponse] = None

    class Config:
        from_attributes = True

# Reimbursement Request DTOs
class ReimbursementCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=100)
    description: Optional[str] = None
    expense_ids: List[int] = Field(..., min_items=1)

class ReimbursementStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(APPROVED|REJECTED)$")
    comment: Optional[str] = None
    reason: Optional[str] = None

class BulkApprovalRequest(BaseModel):
    request_ids: List[int]
    comment: Optional[str] = None

class ReimbursementResponse(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    status: str
    submitter_id: int
    reviewer_id: Optional[int] = None
    submission_date: datetime
    review_date: Optional[datetime] = None
    base_total_amount: float
    created_at: datetime
    
    submitter: Optional[UserBriefResponse] = None
    reviewer: Optional[UserBriefResponse] = None
    expenses: List[ExpenseResponse] = []
    approval_histories: List[ApprovalHistoryResponse] = []

    class Config:
        from_attributes = True

# Audit Log DTOs
class AuditLogResponse(BaseModel):
    id: int
    user_id: Optional[int] = None
    action: str
    table_name: str
    record_id: int
    old_values: Optional[dict] = None
    new_values: Optional[dict] = None
    ip_address: Optional[str] = None
    reason: Optional[str] = None
    timestamp: datetime
    user: Optional[UserBriefResponse] = None

    class Config:
        from_attributes = True

class AuditLogSearchResponse(BaseModel):
    items: List[AuditLogResponse]
    total: int

    class Config:
        from_attributes = True
