from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Date, JSON, Boolean
from sqlalchemy.orm import relationship
from backend.app.database import Base
from backend.app.models.base import SoftDeleteMixin, AuditMixin
import datetime

class ReimbursementRequest(Base, SoftDeleteMixin, AuditMixin):
    __tablename__ = "reimbursement_requests"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    status = Column(String, default="PENDING", nullable=False)  # PENDING, APPROVED, REJECTED
    submitter_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    reviewer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    submission_date = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    review_date = Column(DateTime, nullable=True)
    base_total_amount = Column(Float, default=0.0, nullable=False)

    submitter = relationship("User", foreign_keys=[submitter_id])
    reviewer = relationship("User", foreign_keys=[reviewer_id])
    expenses = relationship("Expense", back_populates="reimbursement", foreign_keys="Expense.reimbursement_id")
    approval_histories = relationship("ApprovalHistory", back_populates="request")

class ApprovalHistory(Base, SoftDeleteMixin, AuditMixin):
    __tablename__ = "approval_history"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("reimbursement_requests.id"), nullable=False)
    reviewer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    action = Column(String, nullable=False)  # SUBMIT, APPROVE, REJECT, COMMENT
    comment = Column(String, nullable=True)
    ip_address = Column(String, nullable=True)

    request = relationship("ReimbursementRequest", back_populates="approval_histories")
    reviewer = relationship("User", foreign_keys=[reviewer_id])

class Comment(Base, SoftDeleteMixin, AuditMixin):
    __tablename__ = "comments"

    id = Column(Integer, primary_key=True, index=True)
    entity_type = Column(String, nullable=False)  # EXPENSE, REIMBURSEMENT
    entity_id = Column(Integer, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    comment_text = Column(String, nullable=False)

    user = relationship("User")

class Notification(Base, SoftDeleteMixin, AuditMixin):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    notification_type = Column(String, nullable=False)  # STATUS, COMMENT, ASSIGNMENT

    user = relationship("User")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String, nullable=False)  # INSERT, UPDATE, DELETE, SOFT_DELETE
    table_name = Column(String, nullable=False)
    record_id = Column(Integer, nullable=False)
    old_values = Column(JSON, nullable=True)
    new_values = Column(JSON, nullable=True)
    ip_address = Column(String, nullable=True)
    reason = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    user = relationship("User")
