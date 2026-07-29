import pytest
from fastapi.testclient import TestClient

def get_auth_headers(client: TestClient, email: str, password: str) -> dict:
    res = client.post(
        "/api/v1/auth/login",
        data={"username": email, "password": password}
    )
    assert res.status_code == 200, res.text
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

def test_user_login(client: TestClient):
    # Test valid credentials
    response = client.post(
        "/api/v1/auth/login",
        data={"username": "employee@company.com", "password": "employee123"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["role"] == "EMPLOYEE"

    # Test invalid credentials
    response = client.post(
        "/api/v1/auth/login",
        data={"username": "employee@company.com", "password": "wrongpassword"}
    )
    assert response.status_code == 401

def test_create_expense_validations(client: TestClient):
    headers = get_auth_headers(client, "employee@company.com", "employee123")
    
    # 1. Test Valid Expense
    expense_data = {
        "title": "Taxi to airport",
        "description": "Travel expense",
        "category_id": 1, # Travel & Lodging (Limit is 100)
        "amount": 45.0,
        "currency_code": "USD",
        "expense_date": "2026-07-28"
    }
    res = client.post("/api/v1/expenses/", json=expense_data, headers=headers)
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["title"] == "Taxi to airport"
    assert data["base_currency_amount"] == 45.0
    assert data["status"] == "DRAFT"

    # 2. Test Negative Amount Validation
    expense_data["amount"] = -10.0
    res = client.post("/api/v1/expenses/", json=expense_data, headers=headers)
    assert res.status_code == 400

    # 3. Test Future Date Validation
    expense_data["amount"] = 50.0
    expense_data["expense_date"] = "2029-12-31" # far future
    res = client.post("/api/v1/expenses/", json=expense_data, headers=headers)
    assert res.status_code == 400

    # 4. Test Category Limit Policy Validation (Limit is 100)
    expense_data["expense_date"] = "2026-07-28"
    expense_data["amount"] = 150.0 # exceeds limit
    res = client.post("/api/v1/expenses/", json=expense_data, headers=headers)
    assert res.status_code == 400
    assert "exceeds the policy limit" in res.json()["message"]

    # 5. Test Duplicate Submission Prevention
    # Submit first valid expense
    expense_data["amount"] = 60.0
    res1 = client.post("/api/v1/expenses/", json=expense_data, headers=headers)
    assert res1.status_code == 200
    # Submit exact duplicate
    res2 = client.post("/api/v1/expenses/", json=expense_data, headers=headers)
    assert res2.status_code == 409
    assert "matching expense" in res2.json()["message"].lower()

def test_reimbursement_lifecycle(client: TestClient):
    emp_headers = get_auth_headers(client, "employee@company.com", "employee123")
    mgr_headers = get_auth_headers(client, "manager@company.com", "manager123")
    
    # 1. Create two valid draft expenses
    exp1_res = client.post(
        "/api/v1/expenses/",
        json={"title": "Client Meal", "amount": 25.0, "currency_code": "USD", "category_id": 2, "expense_date": "2026-07-28"},
        headers=emp_headers
    )
    assert exp1_res.status_code == 200
    exp1_id = exp1_res.json()["id"]

    exp2_res = client.post(
        "/api/v1/expenses/",
        json={"title": "Notebooks", "amount": 30.0, "currency_code": "USD", "category_id": 2, "expense_date": "2026-07-28"},
        headers=emp_headers
    )
    assert exp2_res.status_code == 200
    exp2_id = exp2_res.json()["id"]

    # 2. Submit Reimbursement Request containing these expenses
    req_res = client.post(
        "/api/v1/reimbursements/",
        json={
            "title": "Quarterly office supplies & meals",
            "description": "Team lunch and stationeries",
            "expense_ids": [exp1_id, exp2_id]
        },
        headers=emp_headers
    )
    assert req_res.status_code == 200, req_res.text
    req_data = req_res.json()
    assert req_data["status"] == "PENDING"
    assert req_data["base_total_amount"] == 55.0
    req_id = req_data["id"]

    # Check that expenses have been locked to SUBMITTED
    exp_check = client.get(f"/api/v1/expenses/{exp1_id}", headers=emp_headers)
    assert exp_check.json()["status"] == "SUBMITTED"

    # 3. Manager reviews and approves request
    review_res = client.post(
        f"/api/v1/reimbursements/{req_id}/review",
        json={"status": "APPROVED", "comment": "Receipts look good. Approved.", "reason": "Verified policy compliance"},
        headers=mgr_headers
    )
    assert review_res.status_code == 200, review_res.text
    assert review_res.json()["status"] == "APPROVED"

    # Check that linked expenses are now APPROVED
    exp_check_approved = client.get(f"/api/v1/expenses/{exp1_id}", headers=emp_headers)
    assert exp_check_approved.json()["status"] == "APPROVED"

    # 4. Add comments and read histories
    comment_res = client.post(
        f"/api/v1/reimbursements/{req_id}/comments",
        json={"comment_text": "Thanks for the quick review!"},
        headers=emp_headers
    )
    assert comment_res.status_code == 200
    
    comments_list = client.get(f"/api/v1/reimbursements/{req_id}/comments", headers=emp_headers)
    assert len(comments_list.json()) == 1
    assert comments_list.json()[0]["comment_text"] == "Thanks for the quick review!"
