from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from backend.app.database import get_db
from backend.app.schemas.reimbursement import NotificationResponse
from backend.app.repositories.reimbursement_repository import NotificationRepository
from backend.app.core.deps import get_current_user
from backend.app.models.user import User
from backend.app.core.exceptions import NotFoundError

router = APIRouter()
notification_repo = NotificationRepository()

@router.get("/", response_model=List[NotificationResponse])
def get_my_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return notification_repo.get_user_notifications(db, user_id=current_user.id)

@router.post("/{id}/read", response_model=NotificationResponse)
def mark_notification_read(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notif = notification_repo.mark_as_read(db, notif_id=id, user_id=current_user.id)
    if not notif:
        raise NotFoundError("Notification not found")
    return notif
