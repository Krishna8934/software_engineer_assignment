from sqlalchemy.orm import Session, joinedload
from sqlalchemy import desc, and_
from typing import List, Optional, Tuple
from datetime import datetime
from backend.app.models.reimbursement import ReimbursementRequest, ApprovalHistory, Comment, Notification, AuditLog
from backend.app.models.user import User
from backend.app.core.audit import log_audit_event

class ReimbursementRepository:
    def get_by_id(self, db: Session, request_id: int) -> Optional[ReimbursementRequest]:
        return db.query(ReimbursementRequest).filter(
            ReimbursementRequest.id == request_id,
            ReimbursementRequest.deleted_at.is_(None)
        ).first()

    def get_by_id_detailed(self, db: Session, request_id: int) -> Optional[ReimbursementRequest]:
        """Eagerly loads submitter, reviewer, expenses, comments, and approval history."""
        return db.query(ReimbursementRequest).options(
            joinedload(ReimbursementRequest.submitter),
            joinedload(ReimbursementRequest.reviewer),
            joinedload(ReimbursementRequest.expenses),
            joinedload(ReimbursementRequest.approval_histories)
        ).filter(
            ReimbursementRequest.id == request_id,
            ReimbursementRequest.deleted_at.is_(None)
        ).first()

    def get_user_requests(self, db: Session, user_id: int) -> List[ReimbursementRequest]:
        return db.query(ReimbursementRequest).filter(
            ReimbursementRequest.submitter_id == user_id,
            ReimbursementRequest.deleted_at.is_(None)
        ).order_by(desc(ReimbursementRequest.submission_date)).all()

    def get_pending_requests(self, db: Session, reviewer_dept_id: Optional[int] = None) -> List[ReimbursementRequest]:
        """Gets pending requests. If manager's dept is provided, scopes to employees in that department."""
        query = db.query(ReimbursementRequest).join(User, ReimbursementRequest.submitter_id == User.id).filter(
            ReimbursementRequest.status == "PENDING",
            ReimbursementRequest.deleted_at.is_(None)
        )
        if reviewer_dept_id is not None:
            query = query.filter(User.department_id == reviewer_dept_id)
        return query.order_by(desc(ReimbursementRequest.submission_date)).all()

    def get_all_requests(self, db: Session) -> List[ReimbursementRequest]:
        return db.query(ReimbursementRequest).filter(ReimbursementRequest.deleted_at.is_(None)).order_by(desc(ReimbursementRequest.submission_date)).all()

    def create(self, db: Session, title: str, description: Optional[str], submitter_id: int, total_amount: float) -> ReimbursementRequest:
        db_request = ReimbursementRequest(
            title=title,
            description=description,
            status="PENDING",
            submitter_id=submitter_id,
            base_total_amount=total_amount
        )
        db.add(db_request)
        db.flush()
        log_audit_event(db, "INSERT", db_request, "Reimbursement request submitted")
        db.commit()
        db.refresh(db_request)
        return db_request

    def update_status(self, db: Session, db_request: ReimbursementRequest, status: str, reviewer_id: int, reason: str = None) -> ReimbursementRequest:
        db_request.status = status
        db_request.reviewer_id = reviewer_id
        db_request.review_date = datetime.utcnow()
        db.add(db_request)
        log_audit_event(db, "UPDATE", db_request, reason or f"Reimbursement status changed to {status}")
        db.commit()
        db.refresh(db_request)
        return db_request

    def create_history_record(self, db: Session, request_id: int, reviewer_id: int, action: str, comment: str = None, ip_address: str = None) -> ApprovalHistory:
        history = ApprovalHistory(
            request_id=request_id,
            reviewer_id=reviewer_id,
            action=action,
            comment=comment,
            ip_address=ip_address
        )
        db.add(history)
        db.commit()
        db.refresh(history)
        return history


class CommentRepository:
    def add_comment(self, db: Session, entity_type: str, entity_id: int, user_id: int, comment_text: str) -> Comment:
        db_comment = Comment(
            entity_type=entity_type.upper(),
            entity_id=entity_id,
            user_id=user_id,
            comment_text=comment_text
        )
        db.add(db_comment)
        db.flush()
        log_audit_event(db, "INSERT", db_comment, f"Comment added to {entity_type}")
        db.commit()
        db.refresh(db_comment)
        return db_comment

    def get_comments(self, db: Session, entity_type: str, entity_id: int) -> List[Comment]:
        return db.query(Comment).filter(
            Comment.entity_type == entity_type.upper(),
            Comment.entity_id == entity_id,
            Comment.deleted_at.is_(None)
        ).order_by(desc(Comment.created_at)).all()


class NotificationRepository:
    def create_notification(self, db: Session, user_id: int, title: str, message: str, notification_type: str) -> Notification:
        db_notif = Notification(
            user_id=user_id,
            title=title,
            message=message,
            notification_type=notification_type,
            is_read=False
        )
        db.add(db_notif)
        db.commit()
        db.refresh(db_notif)
        return db_notif

    def get_user_notifications(self, db: Session, user_id: int) -> List[Notification]:
        return db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.deleted_at.is_(None)
        ).order_by(desc(Notification.created_at)).all()

    def mark_as_read(self, db: Session, notif_id: int, user_id: int) -> Optional[Notification]:
        notif = db.query(Notification).filter(
            Notification.id == notif_id,
            Notification.user_id == user_id,
            Notification.deleted_at.is_(None)
        ).first()
        if notif:
            notif.is_read = True
            db.add(notif)
            db.commit()
            db.refresh(notif)
        return notif


class AuditRepository:
    def get_logs(self, db: Session, skip: int = 0, limit: int = 100) -> Tuple[List[AuditLog], int]:
        query = db.query(AuditLog).order_by(desc(AuditLog.timestamp))
        total_count = query.count()
        results = query.offset(skip).limit(limit).all()
        return results, total_count
        
    def search_logs(
        self, 
        db: Session, 
        *, 
        action: Optional[str] = None, 
        table_name: Optional[str] = None, 
        user_id: Optional[int] = None,
        skip: int = 0, 
        limit: int = 100
    ) -> Tuple[List[AuditLog], int]:
        query = db.query(AuditLog)
        if action:
            query = query.filter(AuditLog.action == action)
        if table_name:
            query = query.filter(AuditLog.table_name == table_name)
        if user_id:
            query = query.filter(AuditLog.user_id == user_id)
            
        query = query.order_by(desc(AuditLog.timestamp))
        total = query.count()
        results = query.offset(skip).limit(limit).all()
        return results, total
