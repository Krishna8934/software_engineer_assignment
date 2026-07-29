from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, desc, asc
from typing import List, Optional, Tuple
from datetime import date
from backend.app.models.expense import Expense, ExpenseCategory, Receipt, Currency, ExchangeRate
from backend.app.models.user import User
from backend.app.schemas.expense import ExpenseCreate, ExpenseUpdate, CategoryCreate, CurrencyCreate, ExchangeRateCreate
from backend.app.core.audit import log_audit_event

class ExpenseRepository:
    def get_by_id(self, db: Session, expense_id: int) -> Optional[Expense]:
        return db.query(Expense).filter(Expense.id == expense_id, Expense.deleted_at.is_(None)).first()

    def get_by_ids(self, db: Session, ids: List[int]) -> List[Expense]:
        return db.query(Expense).filter(Expense.id.in_(ids), Expense.deleted_at.is_(None)).all()

    def get_user_expenses(self, db: Session, user_id: int, skip: int = 0, limit: int = 100) -> List[Expense]:
        return db.query(Expense).filter(
            Expense.created_by == user_id, 
            Expense.deleted_at.is_(None)
        ).order_by(desc(Expense.expense_date)).offset(skip).limit(limit).all()

    def search_expenses(
        self,
        db: Session,
        *,
        search_query: Optional[str] = None,
        category_id: Optional[int] = None,
        status: Optional[str] = None,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
        department_id: Optional[int] = None,
        employee_id: Optional[int] = None,
        currency_code: Optional[str] = None,
        min_amount: Optional[float] = None,
        max_amount: Optional[float] = None,
        sort_by: str = "expense_date",
        sort_order: str = "desc",
        skip: int = 0,
        limit: int = 100
    ) -> Tuple[List[Expense], int]:
        """Highly advanced search and filtering for audit, employee summaries, and managers."""
        query = db.query(Expense).join(User, Expense.created_by == User.id).filter(Expense.deleted_at.is_(None))

        # Advanced Filters
        if search_query:
            query = query.filter(
                or_(
                    Expense.title.ilike(f"%{search_query}%"),
                    Expense.description.ilike(f"%{search_query}%")
                )
            )
        if category_id:
            query = query.filter(Expense.category_id == category_id)
        if status:
            query = query.filter(Expense.status == status)
        if start_date:
            query = query.filter(Expense.expense_date >= start_date)
        if end_date:
            query = query.filter(Expense.expense_date <= end_date)
        if department_id:
            query = query.filter(User.department_id == department_id)
        if employee_id:
            query = query.filter(Expense.created_by == employee_id)
        if currency_code:
            query = query.filter(Expense.currency_code == currency_code)
        if min_amount is not None:
            query = query.filter(Expense.amount >= min_amount)
        if max_amount is not None:
            query = query.filter(Expense.amount <= max_amount)

        # Sorting
        sort_col = getattr(Expense, sort_by, Expense.expense_date)
        if sort_order == "desc":
            query = query.order_by(desc(sort_col))
        else:
            query = query.order_by(asc(sort_col))

        total_count = query.count()
        results = query.offset(skip).limit(limit).all()
        return results, total_count

    def create(self, db: Session, obj_in: ExpenseCreate, base_amount: float, rate: float, creator_id: int) -> Expense:
        db_expense = Expense(
            title=obj_in.title,
            description=obj_in.description,
            category_id=obj_in.category_id,
            amount=obj_in.amount,
            currency_code=obj_in.currency_code,
            exchange_rate=rate,
            base_currency_amount=base_amount,
            receipt_id=obj_in.receipt_id,
            expense_date=obj_in.expense_date,
            status="DRAFT",
            created_by=creator_id
        )
        db.add(db_expense)
        db.flush()
        log_audit_event(db, "INSERT", db_expense, "Expense logged in system")
        db.commit()
        db.refresh(db_expense)
        return db_expense

    def update(self, db: Session, db_expense: Expense, obj_in: ExpenseUpdate, base_amount: float = None, rate: float = None, updater_id: int = None) -> Expense:
        update_data = obj_in.model_dump(exclude_unset=True)
        # remove internal field from dict updates
        audit_reason = update_data.pop("audit_reason", None)
        
        for field, value in update_data.items():
            setattr(db_expense, field, value)
            
        if base_amount is not None:
            db_expense.base_currency_amount = base_amount
        if rate is not None:
            db_expense.exchange_rate = rate
            
        if updater_id:
            db_expense.updated_by = updater_id
            
        db.add(db_expense)
        log_audit_event(db, "UPDATE", db_expense, audit_reason or "Expense details updated")
        db.commit()
        db.refresh(db_expense)
        return db_expense

    def update_status(self, db: Session, db_expense: Expense, status: str, reason: str = None) -> Expense:
        db_expense.status = status
        db.add(db_expense)
        log_audit_event(db, "UPDATE", db_expense, reason or f"Expense status changed to {status}")
        db.commit()
        db.refresh(db_expense)
        return db_expense

    def delete(self, db: Session, db_expense: Expense, reason: str = None) -> Expense:
        db_expense.soft_delete(db)
        log_audit_event(db, "SOFT_DELETE", db_expense, reason or "Expense deleted from history")
        return db_expense


class CategoryRepository:
    def get_by_id(self, db: Session, cat_id: int) -> Optional[ExpenseCategory]:
        return db.query(ExpenseCategory).filter(ExpenseCategory.id == cat_id, ExpenseCategory.deleted_at.is_(None)).first()

    def get_categories(self, db: Session) -> List[ExpenseCategory]:
        return db.query(ExpenseCategory).filter(ExpenseCategory.deleted_at.is_(None)).all()

    def create(self, db: Session, obj_in: CategoryCreate) -> ExpenseCategory:
        db_cat = ExpenseCategory(
            name=obj_in.name,
            description=obj_in.description,
            max_limit=obj_in.max_limit
        )
        db.add(db_cat)
        db.flush()
        log_audit_event(db, "INSERT", db_cat, "Expense category created")
        db.commit()
        db.refresh(db_cat)
        return db_cat


class ReceiptRepository:
    def get_by_id(self, db: Session, receipt_id: int) -> Optional[Receipt]:
        return db.query(Receipt).filter(Receipt.id == receipt_id, Receipt.deleted_at.is_(None)).first()

    def create(self, db: Session, filename: str, file_path: str, size: int, mime: str, ocr_data: dict = None) -> Receipt:
        db_receipt = Receipt(
            filename=filename,
            file_path=file_path,
            file_size=size,
            mime_type=mime,
            ocr_data=ocr_data
        )
        db.add(db_receipt)
        db.flush()
        log_audit_event(db, "INSERT", db_receipt, "Receipt file uploaded")
        db.commit()
        db.refresh(db_receipt)
        return db_receipt


class CurrencyRepository:
    def get_currencies(self, db: Session) -> List[Currency]:
        return db.query(Currency).filter(Currency.deleted_at.is_(None)).all()

    def get_by_code(self, db: Session, code: str) -> Optional[Currency]:
        return db.query(Currency).filter(Currency.code == code, Currency.deleted_at.is_(None)).first()

    def create(self, db: Session, obj_in: CurrencyCreate) -> Currency:
        db_curr = Currency(
            code=obj_in.code.upper(),
            name=obj_in.name,
            symbol=obj_in.symbol,
            is_base=obj_in.is_base
        )
        db.add(db_curr)
        db.flush()
        log_audit_event(db, "INSERT", db_curr, "New currency added")
        db.commit()
        db.refresh(db_curr)
        return db_curr

    def get_exchange_rate(self, db: Session, source: str, target: str) -> Optional[float]:
        # base currency conversion rule
        if source == target:
            return 1.0
            
        rate_entry = db.query(ExchangeRate).filter(
            ExchangeRate.source_currency == source,
            ExchangeRate.target_currency == target,
            ExchangeRate.deleted_at.is_(None)
        ).order_by(desc(ExchangeRate.effective_date)).first()
        
        return rate_entry.rate if rate_entry else None

    def get_all_exchange_rates(self, db: Session) -> List[ExchangeRate]:
        return db.query(ExchangeRate).filter(ExchangeRate.deleted_at.is_(None)).all()

    def create_exchange_rate(self, db: Session, obj_in: ExchangeRateCreate) -> ExchangeRate:
        db_rate = ExchangeRate(
            source_currency=obj_in.source_currency.upper(),
            target_currency=obj_in.target_currency.upper(),
            rate=obj_in.rate,
            effective_date=obj_in.effective_date
        )
        db.add(db_rate)
        db.flush()
        log_audit_event(db, "INSERT", db_rate, f"Exchange rate logged: {db_rate.source_currency}->{db_rate.target_currency}")
        db.commit()
        db.refresh(db_rate)
        return db_rate
