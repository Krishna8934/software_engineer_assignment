from pydantic import BaseModel, Field, field_validator
from typing import Optional, List
from datetime import date, datetime

# Currency DTOs
class CurrencyCreate(BaseModel):
    code: str = Field(..., min_length=3, max_length=3) # e.g. USD
    name: str
    symbol: str
    is_base: int = 0

class CurrencyResponse(CurrencyCreate):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Exchange Rate DTOs
class ExchangeRateCreate(BaseModel):
    source_currency: str = Field(..., min_length=3, max_length=3)
    target_currency: str = Field(..., min_length=3, max_length=3)
    rate: float = Field(..., gt=0.0)
    effective_date: date = Field(default_factory=date.today)

class ExchangeRateResponse(ExchangeRateCreate):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Category DTOs
class CategoryCreate(BaseModel):
    name: str
    description: Optional[str] = None
    max_limit: Optional[float] = Field(default=None, gt=0.0)

class CategoryResponse(CategoryCreate):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Receipt DTOs
class ReceiptResponse(BaseModel):
    id: int
    filename: str
    file_path: str
    file_size: int
    mime_type: str
    ocr_data: Optional[dict] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Expense DTOs
class ExpenseCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=100)
    description: Optional[str] = None
    category_id: int
    amount: float = Field(..., gt=0.0) # Prevents negative or zero amounts
    currency_code: str = Field(..., min_length=3, max_length=3)
    expense_date: date
    receipt_id: Optional[int] = None

    @field_validator("expense_date")
    @classmethod
    def validate_expense_date(cls, v: date) -> date:
        if v > date.today():
            raise ValueError("Expense date cannot be in the future")
        return v

class ExpenseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[int] = None
    amount: Optional[float] = Field(default=None, gt=0.0)
    currency_code: Optional[str] = None
    expense_date: Optional[date] = None
    receipt_id: Optional[int] = None
    audit_reason: Optional[str] = Field(default=None, description="Reason for modification")

    @field_validator("expense_date")
    @classmethod
    def validate_expense_date(cls, v: Optional[date]) -> Optional[date]:
        if v and v > date.today():
            raise ValueError("Expense date cannot be in the future")
        return v

class ExpenseResponse(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    category_id: int
    amount: float
    currency_code: str
    exchange_rate: float
    base_currency_amount: float
    receipt_id: Optional[int] = None
    expense_date: date
    status: str
    created_by: int
    updated_by: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    category: Optional[CategoryResponse] = None
    receipt: Optional[ReceiptResponse] = None

    class Config:
        from_attributes = True

class ExpenseSearchResponse(BaseModel):
    items: List[ExpenseResponse]
    total: int

    class Config:
        from_attributes = True
