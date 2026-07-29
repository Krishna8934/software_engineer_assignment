from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional, Dict, Any
from datetime import datetime
import csv
import io
from backend.app.schemas.reimbursement import ReimbursementCreate, ReimbursementStatusUpdate, BulkApprovalRequest
from backend.app.repositories.reimbursement_repository import ReimbursementRepository, NotificationRepository
from backend.app.repositories.expense_repository import ExpenseRepository
from backend.app.repositories.user_repository import UserRepository, DepartmentRepository
from backend.app.models.reimbursement import ReimbursementRequest, ApprovalHistory
from backend.app.models.expense import Expense, ExpenseCategory
from backend.app.models.user import User, Department
from backend.app.core.exceptions import ValidationError, NotFoundError, PermissionDeniedError

class ReimbursementService:
    def __init__(self):
        self.reimbursement_repo = ReimbursementRepository()
        self.expense_repo = ExpenseRepository()
        self.user_repo = UserRepository()
        self.dept_repo = DepartmentRepository()
        self.notification_repo = NotificationRepository()

    def submit_request(self, db: Session, obj_in: ReimbursementCreate, user_id: int) -> ReimbursementRequest:
        # Load user
        user = self.user_repo.get_by_id(db, user_id)
        if not user:
            raise NotFoundError("User not found")
            
        # Get expenses
        expenses = self.expense_repo.get_by_ids(db, obj_in.expense_ids)
        if len(expenses) != len(obj_in.expense_ids):
            raise ValidationError("One or more expense IDs are invalid or already deleted.")
            
        total_amount = 0.0
        for exp in expenses:
            # Check owner
            if exp.created_by != user_id:
                raise PermissionDeniedError("You do not own one or more of the selected expenses.")
            # Check status
            if exp.status != "DRAFT":
                raise ValidationError(f"Expense '{exp.title}' has already been submitted in another request.")
            total_amount += exp.base_currency_amount

        # Create Reimbursement Request
        request = self.reimbursement_repo.create(db, obj_in.title, obj_in.description, user_id, total_amount)
        
        # Link expenses and update status
        for exp in expenses:
            exp.status = "SUBMITTED"
            exp.reimbursement_id = request.id
            db.add(exp)
            
        # Add approval history record
        self.reimbursement_repo.create_history_record(
            db, request_id=request.id, reviewer_id=user_id, action="SUBMIT", comment="Submitted request"
        )
        
        # Send Notification to Department Manager
        if user.department and user.department.manager_id:
            self.notification_repo.create_notification(
                db,
                user_id=user.department.manager_id,
                title="New Reimbursement Request",
                message=f"{user.full_name} submitted a request: '{request.title}' for {total_amount:.2f} USD.",
                notification_type="ASSIGNMENT"
            )
            
        db.commit()
        return request

    def review_request(
        self, db: Session, request_id: int, obj_in: ReimbursementStatusUpdate, reviewer_id: int, ip_address: str = None
    ) -> ReimbursementRequest:
        request = self.reimbursement_repo.get_by_id(db, request_id)
        if not request:
            raise NotFoundError("Reimbursement request not found")
            
        if request.status != "PENDING":
            raise ValidationError("This request has already been processed.")
            
        reviewer = self.user_repo.get_by_id(db, reviewer_id)
        if not reviewer:
            raise NotFoundError("Reviewer not found")

        # Validate Role / Permissions
        # Manager can only review requests in their own department (unless Admin)
        if reviewer.role == "MANAGER":
            submitter = self.user_repo.get_by_id(db, request.submitter_id)
            if not submitter or submitter.department_id != reviewer.department_id:
                raise PermissionDeniedError("Managers can only approve requests from their own department.")
        elif reviewer.role != "ADMIN":
            raise PermissionDeniedError("Only managers and admins can review reimbursement requests.")

        # Update Request Status
        request = self.reimbursement_repo.update_status(db, request, obj_in.status, reviewer_id, obj_in.reason)
        
        # Update linked expenses status
        for exp in request.expenses:
            exp.status = obj_in.status
            db.add(exp)
            
        # Create approval history record
        self.reimbursement_repo.create_history_record(
            db, request_id=request.id, reviewer_id=reviewer_id, action=obj_in.status, comment=obj_in.comment, ip_address=ip_address
        )
        
        # Notify Submitter
        self.notification_repo.create_notification(
            db,
            user_id=request.submitter_id,
            title=f"Reimbursement Request {obj_in.status.capitalize()}",
            message=f"Your request '{request.title}' was {obj_in.status.lower()} by {reviewer.full_name}.",
            notification_type="STATUS"
        )
        
        db.commit()
        return request

    def bulk_approve(self, db: Session, obj_in: BulkApprovalRequest, reviewer_id: int, ip_address: str = None) -> List[int]:
        success_ids = []
        for req_id in obj_in.request_ids:
            try:
                status_update = ReimbursementStatusUpdate(status="APPROVED", comment=obj_in.comment, reason="Bulk approval")
                self.review_request(db, req_id, status_update, reviewer_id, ip_address)
                success_ids.append(req_id)
            except Exception:
                # In real life, log individual errors. For bulk, we can continue or roll back.
                # Let's let individual errors fail silently or bubble. We proceed item by item.
                pass
        return success_ids

    def get_department_statistics(self, db: Session, department_id: Optional[int] = None) -> List[Dict[str, Any]]:
        """Returns statistics for each department regarding approved spending and budget usage."""
        query = db.query(Department).filter(Department.deleted_at.is_(None))
        if department_id:
            query = query.filter(Department.id == department_id)
        departments = query.all()
        stats = []
        for dept in departments:
            # Sum approved expenses for employees in this department
            total_spent = db.query(func.sum(Expense.base_currency_amount)).join(
                User, Expense.created_by == User.id
            ).filter(
                User.department_id == dept.id,
                Expense.status == "APPROVED",
                Expense.deleted_at.is_(None)
            ).scalar() or 0.0

            stats.append({
                "department_id": dept.id,
                "name": dept.name,
                "code": dept.code,
                "budget": dept.budget,
                "total_spent": float(total_spent),
                "budget_utilization": float(round((total_spent / dept.budget * 100), 2)) if dept.budget > 0 else 0.0
            })
        return stats

    def get_analytics(self, db: Session) -> Dict[str, Any]:
        """Calculates global metrics, category distributions, monthly charts, and approval durations."""
        # 1. High level metrics
        total_reimbursed = db.query(func.sum(Expense.base_currency_amount)).filter(
            Expense.status == "APPROVED", Expense.deleted_at.is_(None)
        ).scalar() or 0.0

        total_pending = db.query(func.sum(ReimbursementRequest.base_total_amount)).filter(
            ReimbursementRequest.status == "PENDING", ReimbursementRequest.deleted_at.is_(None)
        ).scalar() or 0.0

        # 2. Spend by Category
        category_breakdown = db.query(
            ExpenseCategory.name, 
            func.sum(Expense.base_currency_amount)
        ).join(
            Expense, Expense.category_id == ExpenseCategory.id
        ).filter(
            Expense.status == "APPROVED",
            Expense.deleted_at.is_(None)
        ).group_by(ExpenseCategory.name).all()
        
        category_data = [{"category": name, "spent": float(spent)} for name, spent in category_breakdown]

        # 3. Spend by Month (approved expenses)
        # SQLite vs Postgres date grouping fallback
        is_sqlite = db.bind.dialect.name == "sqlite"
        if is_sqlite:
            month_field = func.strftime("%Y-%m", Expense.expense_date)
        else:
            month_field = func.to_char(Expense.expense_date, "YYYY-MM")

        monthly_spending = db.query(
            month_field.label("month"),
            func.sum(Expense.base_currency_amount)
        ).filter(
            Expense.status == "APPROVED",
            Expense.deleted_at.is_(None)
        ).group_by("month").order_by("month").all()
        
        monthly_data = [{"month": row[0], "spent": float(row[1])} for row in monthly_spending]

        # 4. Average approval time in hours
        # In SQLite, date subtraction is not direct. We can simulate it or calculate averages from history
        approved_requests = db.query(ReimbursementRequest).filter(
            ReimbursementRequest.status == "APPROVED",
            ReimbursementRequest.review_date.isnot(None),
            ReimbursementRequest.deleted_at.is_(None)
        ).all()
        
        total_hours = 0.0
        count = 0
        for req in approved_requests:
            diff = req.review_date - req.submission_date
            total_hours += diff.total_seconds() / 3600.0
            count += 1
            
        avg_approval_time_hours = float(round(total_hours / count, 2)) if count > 0 else 0.0

        return {
            "total_reimbursed": float(total_reimbursed),
            "total_pending": float(total_pending),
            "avg_approval_time_hours": avg_approval_time_hours,
            "category_breakdown": category_data,
            "monthly_spending": monthly_data
        }

    def generate_csv_report(self, db: Session, user_id: int) -> str:
        """Generates a CSV string containing the user's reimbursement history."""
        requests = self.reimbursement_repo.get_user_requests(db, user_id)
        
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Request ID", "Title", "Status", "Submission Date", "Base Currency Amount (USD)"])
        
        for req in requests:
            writer.writerow([
                req.id, 
                req.title, 
                req.status, 
                req.submission_date.strftime("%Y-%m-%d %H:%M:%S") if req.submission_date else "", 
                req.base_total_amount
            ])
            
        return output.getvalue()
