from sqlalchemy.orm import Session
from backend.app.database import SessionLocal, engine, Base
from backend.app.core.security import get_password_hash
from backend.app.models.user import User, Department
from backend.app.models.expense import Currency, ExchangeRate, ExpenseCategory
import datetime

def seed_db(db: Session):
    # 1. Create Base Tables
    Base.metadata.create_all(bind=engine)
    
    # 2. Seed Currencies
    currencies = [
        {"code": "USD", "name": "US Dollar", "symbol": "$", "is_base": 1},
        {"code": "EUR", "name": "Euro", "symbol": "€", "is_base": 0},
        {"code": "GBP", "name": "British Pound", "symbol": "£", "is_base": 0},
        {"code": "INR", "name": "Indian Rupee", "symbol": "₹", "is_base": 0},
    ]
    for c in currencies:
        if not db.query(Currency).filter(Currency.code == c["code"]).first():
            db.add(Currency(**c))
    db.commit()

    # 3. Seed Exchange Rates (relative to USD)
    rates = [
        {"source_currency": "EUR", "target_currency": "USD", "rate": 1.09, "effective_date": datetime.date.today()},
        {"source_currency": "GBP", "target_currency": "USD", "rate": 1.28, "effective_date": datetime.date.today()},
        {"source_currency": "INR", "target_currency": "USD", "rate": 0.012, "effective_date": datetime.date.today()},
        {"source_currency": "USD", "target_currency": "USD", "rate": 1.0, "effective_date": datetime.date.today()},
    ]
    for r in rates:
        existing = db.query(ExchangeRate).filter(
            ExchangeRate.source_currency == r["source_currency"],
            ExchangeRate.target_currency == r["target_currency"]
        ).first()
        if not existing:
            db.add(ExchangeRate(**r))
    db.commit()

    # 4. Seed Expense Categories
    categories = [
        {"name": "Travel & Lodging", "description": "Flights, hotels, taxi fares, public transport", "max_limit": 1000.0},
        {"name": "Meals & Entertainment", "description": "Business dinners, lunches, client meals", "max_limit": 200.0},
        {"name": "Office Supplies", "description": "Stationery, small hardware, office furniture", "max_limit": 500.0},
        {"name": "Software & SaaS", "description": "Product subscriptions, digital tools", "max_limit": 300.0},
        {"name": "Professional Development", "description": "Courses, certifications, books", "max_limit": 2000.0},
        {"name": "Utilities & Internet", "description": "Work from home internet, phone bill reimbursements", "max_limit": 150.0},
        {"name": "Others", "description": "Miscellaneous work expenses", "max_limit": None},
    ]
    for cat in categories:
        if not db.query(ExpenseCategory).filter(ExpenseCategory.name == cat["name"]).first():
            db.add(ExpenseCategory(**cat))
    db.commit()

    # 5. Seed Departments
    departments = [
        {"name": "Engineering", "code": "ENG", "budget": 100000},
        {"name": "Marketing", "code": "MKT", "budget": 40000},
        {"name": "Sales", "code": "SLS", "budget": 60000},
        {"name": "Human Resources", "code": "HR", "budget": 20000},
    ]
    db_depts = {}
    for dept in departments:
        existing = db.query(Department).filter(Department.code == dept["code"]).first()
        if not existing:
            db_dept = Department(**dept)
            db.add(db_dept)
            db.commit()
            db_depts[dept["code"]] = db_dept
        else:
            db_depts[dept["code"]] = existing

    # 6. Seed Users
    # Admin User
    if not db.query(User).filter(User.email == "admin@company.com").first():
        admin = User(
            email="admin@company.com",
            full_name="Alice Admin",
            hashed_password=get_password_hash("admin123"),
            role="ADMIN",
            department_id=db_depts["ENG"].id,
            is_active=True
        )
        db.add(admin)
        
    # Manager User
    manager = db.query(User).filter(User.email == "manager@company.com").first()
    if not manager:
        manager = User(
            email="manager@company.com",
            full_name="Bob Manager",
            hashed_password=get_password_hash("manager123"),
            role="MANAGER",
            department_id=db_depts["ENG"].id,
            is_active=True
        )
        db.add(manager)
        db.commit()
        
    # Assign Manager as department manager for ENG
    db_depts["ENG"].manager_id = manager.id
    db.add(db_depts["ENG"])
    db.commit()

    # Employee User
    if not db.query(User).filter(User.email == "employee@company.com").first():
        employee = User(
            email="employee@company.com",
            full_name="Charlie Employee",
            hashed_password=get_password_hash("employee123"),
            role="EMPLOYEE",
            department_id=db_depts["ENG"].id,
            is_active=True
        )
        db.add(employee)
    
    db.commit()

def run_seed():
    db = SessionLocal()
    try:
        seed_db(db)
        print("Database seeded successfully.")
    finally:
        db.close()

if __name__ == "__main__":
    run_seed()
