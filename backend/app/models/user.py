from sqlalchemy import Column, Integer, String, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.database import Base
from backend.app.models.base import SoftDeleteMixin, AuditMixin

class User(Base, SoftDeleteMixin, AuditMixin):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    role = Column(String, default="EMPLOYEE", nullable=False)  # EMPLOYEE, MANAGER, ADMIN
    department_id = Column(Integer, ForeignKey("departments.id", use_alter=True, name="fk_user_department"), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)

    department = relationship("Department", foreign_keys=[department_id], back_populates="employees")
    managed_departments = relationship("Department", foreign_keys="Department.manager_id", back_populates="manager")
    expenses = relationship("Expense", back_populates="creator", foreign_keys="Expense.created_by")

class Department(Base, SoftDeleteMixin, AuditMixin):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True, nullable=False)
    code = Column(String, unique=True, index=True, nullable=False)
    budget = Column(Integer, default=0, nullable=False)  # in base currency cents/units (e.g. integer)
    manager_id = Column(Integer, ForeignKey("users.id", use_alter=True, name="fk_department_manager"), nullable=True)

    manager = relationship("User", foreign_keys=[manager_id], back_populates="managed_departments")
    employees = relationship("User", foreign_keys=[User.department_id], back_populates="department")
