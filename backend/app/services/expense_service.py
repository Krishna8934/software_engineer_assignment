from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, date
from backend.app.schemas.expense import ExpenseCreate, ExpenseUpdate
from backend.app.repositories.expense_repository import ExpenseRepository, CategoryRepository, CurrencyRepository
from backend.app.models.expense import Expense
from backend.app.core.exceptions import ValidationError, DuplicateError, NotFoundError
from backend.app.core.config import settings

class ExpenseService:
    def __init__(self):
        self.expense_repo = ExpenseRepository()
        self.category_repo = CategoryRepository()
        self.currency_repo = CurrencyRepository()

    def get_exchange_rate_to_base(self, db: Session, currency_code: str) -> float:
        currency_code = currency_code.upper()
        if currency_code == settings.BASE_CURRENCY:
            return 1.0
            
        rate = self.currency_repo.get_exchange_rate(db, currency_code, settings.BASE_CURRENCY)
        if rate is None:
            raise ValidationError(
                detail=f"Exchange rate from {currency_code} to base currency ({settings.BASE_CURRENCY}) not found.",
                error_code="INVALID_CURRENCY_RATE"
            )
        return rate

    def check_duplicate_expense(
        self, db: Session, user_id: int, amount: float, currency_code: str, expense_date: date, category_id: int, exclude_id: Optional[int] = None
    ) -> None:
        """Checks if a similar expense was already submitted to prevent duplicate entries."""
        query = db.query(Expense).filter(
            Expense.created_by == user_id,
            Expense.amount == amount,
            Expense.currency_code == currency_code.upper(),
            Expense.expense_date == expense_date,
            Expense.category_id == category_id,
            Expense.deleted_at.is_(None)
        )
        if exclude_id:
            query = query.filter(Expense.id != exclude_id)
            
        duplicate = query.first()
        if duplicate:
            raise DuplicateError(
                detail="A matching expense (same date, amount, currency, and category) has already been recorded."
            )

    def validate_policy_limit(self, db: Session, category_id: int, base_amount: float) -> None:
        """Verifies if the expense amount exceeds the category policy limit."""
        category = self.category_repo.get_by_id(db, category_id)
        if not category:
            raise NotFoundError("Category not found")
            
        if category.max_limit and base_amount > category.max_limit:
            raise ValidationError(
                detail=f"Expense of {base_amount:.2f} USD exceeds the policy limit of {category.max_limit:.2f} USD for category '{category.name}'."
            )

    def create_expense(self, db: Session, obj_in: ExpenseCreate, user_id: int) -> Expense:
        # Validate Currency
        curr = self.currency_repo.get_by_code(db, obj_in.currency_code)
        if not curr:
            raise ValidationError(detail=f"Unsupported currency: {obj_in.currency_code}", error_code="INVALID_CURRENCY")
            
        # Check Duplicate
        self.check_duplicate_expense(db, user_id, obj_in.amount, obj_in.currency_code, obj_in.expense_date, obj_in.category_id)
        
        # Calculate Base Currency Conversion
        rate = self.get_exchange_rate_to_base(db, obj_in.currency_code)
        base_amount = float(round(obj_in.amount * rate, 2))
        
        # Policy limit check
        self.validate_policy_limit(db, obj_in.category_id, base_amount)
        
        # Store
        return self.expense_repo.create(db, obj_in, base_amount, rate, user_id)

    def update_expense(self, db: Session, expense_id: int, obj_in: ExpenseUpdate, user_id: int) -> Expense:
        db_expense = self.expense_repo.get_by_id(db, expense_id)
        if not db_expense:
            raise NotFoundError("Expense record not found")
            
        # Only creator can update
        if db_expense.created_by != user_id:
            raise ValidationError("You do not have permission to modify this expense.")
            
        # Cannot modify submitted expenses
        if db_expense.status != "DRAFT":
            raise ValidationError("Cannot update expense that has already been submitted or approved.")

        # Recalculate currency details if amount/currency changes
        amount = obj_in.amount if obj_in.amount is not None else db_expense.amount
        currency = obj_in.currency_code if obj_in.currency_code is not None else db_expense.currency_code
        expense_date = obj_in.expense_date if obj_in.expense_date is not None else db_expense.expense_date
        category_id = obj_in.category_id if obj_in.category_id is not None else db_expense.category_id

        # Verify Currency code
        if obj_in.currency_code:
            curr = self.currency_repo.get_by_code(db, obj_in.currency_code)
            if not curr:
                raise ValidationError(detail=f"Unsupported currency: {obj_in.currency_code}")

        # Check Duplicates
        if obj_in.amount or obj_in.currency_code or obj_in.expense_date or obj_in.category_id:
            self.check_duplicate_expense(db, user_id, amount, currency, expense_date, category_id, exclude_id=expense_id)

        base_amount = None
        rate = None
        if obj_in.amount is not None or obj_in.currency_code is not None:
            rate = self.get_exchange_rate_to_base(db, currency)
            base_amount = float(round(amount * rate, 2))
            
            # Policy limit check
            self.validate_policy_limit(db, category_id, base_amount)

        return self.expense_repo.update(db, db_expense, obj_in, base_amount, rate, user_id)

    def delete_expense(self, db: Session, expense_id: int, user_id: int) -> Expense:
        db_expense = self.expense_repo.get_by_id(db, expense_id)
        if not db_expense:
            raise NotFoundError("Expense record not found")
            
        if db_expense.created_by != user_id:
            raise ValidationError("You do not have permission to delete this expense.")
            
        if db_expense.status != "DRAFT":
            raise ValidationError("Cannot delete expense that has already been submitted.")
            
        return self.expense_repo.delete(db, db_expense, "Employee deleted expense draft")
