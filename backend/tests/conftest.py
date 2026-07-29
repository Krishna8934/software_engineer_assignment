import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from backend.app.main import app
from backend.app.database import Base, get_db
from backend.app.core.security import get_password_hash
from backend.app.models.user import User, Department
from backend.app.models.expense import Currency, ExchangeRate, ExpenseCategory
import datetime

@pytest.fixture(scope="function")
def db():
    # Fresh in-memory database with StaticPool to keep the connection open
    test_engine = create_engine(
        "sqlite://", 
        connect_args={"check_same_thread": False},
        poolclass=StaticPool
    )
    Base.metadata.create_all(bind=test_engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    
    db_session = TestingSessionLocal()
    
    # Seed core dependencies for test suites
    # 1. Base currencies
    usd = Currency(code="USD", name="US Dollar", symbol="$", is_base=1)
    eur = Currency(code="EUR", name="Euro", symbol="€", is_base=0)
    db_session.add(usd)
    db_session.add(eur)
    
    # 2. Exchange rate
    rate = ExchangeRate(source_currency="EUR", target_currency="USD", rate=1.10, effective_date=datetime.date.today())
    db_session.add(rate)
    
    # 3. Category
    cat1 = ExpenseCategory(name="Travel & Lodging", description="Flights etc", max_limit=100.0) # low limit for testing
    cat2 = ExpenseCategory(name="Others", description="Misc", max_limit=None)
    db_session.add(cat1)
    db_session.add(cat2)
    
    # 4. Department
    dept = Department(name="Engineering", code="ENG", budget=5000)
    db_session.add(dept)
    db_session.commit()
    
    # 5. Seed Users
    # Manager
    manager = User(
        email="manager@company.com",
        full_name="Bob Manager",
        hashed_password=get_password_hash("manager123"),
        role="MANAGER",
        department_id=dept.id,
        is_active=True
    )
    db_session.add(manager)
    db_session.commit()
    
    dept.manager_id = manager.id
    db_session.add(dept)
    
    # Employee
    employee = User(
        email="employee@company.com",
        full_name="Charlie Employee",
        hashed_password=get_password_hash("employee123"),
        role="EMPLOYEE",
        department_id=dept.id,
        is_active=True
    )
    db_session.add(employee)
    db_session.commit()
    
    yield db_session
    
    db_session.close()
    Base.metadata.drop_all(bind=test_engine)

@pytest.fixture(scope="function")
def client(db):
    def override_get_db():
        try:
            yield db
        finally:
            pass
            
    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()
