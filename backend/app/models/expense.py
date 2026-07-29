from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Date, JSON
from sqlalchemy.orm import relationship
from backend.app.database import Base
from backend.app.models.base import SoftDeleteMixin, AuditMixin
import datetime

class Currency(Base, SoftDeleteMixin, AuditMixin):
    __tablename__ = "currencies"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, unique=True, index=True, nullable=False) # e.g. USD, EUR, INR
    name = Column(String, nullable=False)
    symbol = Column(String, nullable=False)
    is_base = Column(Integer, default=0, nullable=False) # 1 if base currency (USD)

class ExchangeRate(Base, SoftDeleteMixin, AuditMixin):
    __tablename__ = "exchange_rates"

    id = Column(Integer, primary_key=True, index=True)
    source_currency = Column(String, nullable=False) # e.g. EUR
    target_currency = Column(String, nullable=False) # e.g. USD
    rate = Column(Float, nullable=False)
    effective_date = Column(Date, nullable=False, default=datetime.date.today)

class ExpenseCategory(Base, SoftDeleteMixin, AuditMixin):
    __tablename__ = "expense_categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True, nullable=False)
    description = Column(String, nullable=True)
    max_limit = Column(Float, nullable=True) # Max amount allowed per expense item (optional validation)

class Receipt(Base, SoftDeleteMixin, AuditMixin):
    __tablename__ = "receipts"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    file_size = Column(Integer, nullable=False) # in bytes
    mime_type = Column(String, nullable=False)
    ocr_data = Column(JSON, nullable=True) # Stored OCR text extraction results

class Expense(Base, SoftDeleteMixin, AuditMixin):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    category_id = Column(Integer, ForeignKey("expense_categories.id"), nullable=False)
    amount = Column(Float, nullable=False) # original currency amount
    currency_code = Column(String, ForeignKey("currencies.code"), nullable=False)
    exchange_rate = Column(Float, default=1.0, nullable=False) # conversion rate to base currency
    base_currency_amount = Column(Float, nullable=False) # amount * exchange_rate
    receipt_id = Column(Integer, ForeignKey("receipts.id"), nullable=True)
    expense_date = Column(Date, nullable=False)
    status = Column(String, default="DRAFT", nullable=False) # DRAFT, SUBMITTED, REIMBURSED
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    updated_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    # Audit reason (filled temporarily per request for the listener)
    audit_reason = Column(String, nullable=True)

    category = relationship("ExpenseCategory")
    currency = relationship("Currency", foreign_keys=[currency_code])
    receipt = relationship("Receipt")
    creator = relationship("User", foreign_keys=[created_by], back_populates="expenses")
    updator = relationship("User", foreign_keys=[updated_by])
    
    # Association with reimbursement request
    reimbursement_id = Column(Integer, ForeignKey("reimbursement_requests.id", ondelete="SET NULL"), nullable=True)
    reimbursement = relationship("ReimbursementRequest", back_populates="expenses", foreign_keys=[reimbursement_id])
