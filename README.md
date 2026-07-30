# 💼 Enterprise Expense Reimbursement & Auditing Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)

A production-grade, corporate SaaS platform built with **Clean Architecture**, **Strict Policy Enforcement**, **Historical Multi-Currency Conversions**, and a **Dynamic Database Auditing Framework**. 

This system helps organizations streamline reimbursement claims, track departmental budget utilization, audit financial logs, and ensure strict corporate policy compliance across employee, manager, and administrator workflows.

---

## 📸 Visual Walkthrough & Product Tour

Here is a step-by-step visual demonstration of the platform's core workflows, showcasing both the user-facing interface and the robust business logic operating under the hood.

### 🔐 1. Seamless Multi-Role Authentication
To allow rapid evaluation, the platform includes a customized login interface with pre-seeded demo role accounts.

#### 👤 Quick Demo Role Selection
![Quick Demo Login](screenshots/login_quick_demo_role.png)
> **Under the Hood**: Selecting a role automatically populates the form with credentials. Users can switch contexts instantly between an Employee (logging claims), a Manager (reviewing/approving budgets), and an Administrator (configuring policies and auditing database diffs).

#### 🚪 Manager Portal Login
![Manager Logging In](screenshots/manager_logging_in.png)
> **Under the Hood**: Pressing the sign-in button triggers a secure POST request to `/api/v1/auth/token`. The FastAPI backend verifies the Argon2/Bcrypt hashed password, generates a cryptographically signed JWT token, and stores it in a secure HTTP-only cookie to authorize subsequent operations.

---

### 📝 2. Employee Workspace & Expense Logging
Employees are equipped with a dynamic dashboard to draft individual expenses, scan receipts using simulated OCR, check policy compliance, and submit batch reimbursement requests.

#### 📁 Employee Dashboard (Initial Empty State)
![Employee Home Empty State](screenshots/Employee-Dashboard-Home-Empty-State.png)
> **Under the Hood**: When no claims exist, the dashboard provides a clean empty state. The application queries the repository layer for draft expenses associated with the user's ID, returning an empty list and rendering this friendly onboarding view.

#### 📄 Expense Entry Ledger (Draft Expenses Logged)
![Employee Dashboard with Drafts](screenshots/Employee-Dashboard-(Draft-Expense-Logged).png)
> **Under the Hood**: As draft expenses are recorded, they populate the main ledger. Each draft lists the raw merchant details, currency, original amount, category (e.g., Travel, Meals), and receipt attachment status. These drafts remain fully editable until submitted for reimbursement.

#### 🔍 Receipt Upload & OCR Auto-Extraction
![OCR Auto Extraction](screenshots/Receipt-Upload-OCR-Auto-Extraction.png)
> **Under the Hood**: Dragging and dropping a receipt triggers the `ReceiptOCRService`. The backend parses structural metadata from the file name (e.g., `Uber_Travel_150_USD_2026-07-28.pdf`) to simulate machine learning extraction, automatically filling out the Merchant, Category, Amount, Date, and Currency fields in the form.

#### 🚨 Spending Policy Limit Validation Failure
![Spending Policy Failure](screenshots/Spending-Policy-Limit-Validation-Failure.png)
> **Under the Hood**: Before saving an expense, the `PolicyService` runs business rules. If an employee logs a meal expense exceeding the corporate meal policy limit (e.g., $100), the backend immediately rejects the write operation, throwing a validation warning to block compliance violations before they reach the database.

#### 📥 Selecting Expenses for Submission
![Select for Submission](screenshots/Expense-Selected-for-Submission.png)
> **Under the Hood**: Employees can select multiple draft expenses from the ledger using checkboxes. The frontend aggregates their values and prepares a single, unified reimbursement request payload containing all selected expense IDs.

#### 💬 Reimbursement Request Confirmation Modal
![Submission Confirmation](screenshots/Submit-Reimbursement-Request-Confirmation.png)
> **Under the Hood**: Upon clicking "Submit", a confirmation modal displays the consolidated summary. Confirming sends a POST request to `/api/v1/reimbursements`, changing the selected expenses' status from `DRAFT` to `PENDING` and locking them from further edits.

#### 🕒 Submitted Requests Ledger (Pending Status)
![Submitted Pending Requests](screenshots/Employee-Submitted-Requests-Ledger-(Pending-Status).png)
> **Under the Hood**: Once submitted, requests move to the reimbursement ledger. They display a status of `PENDING`, awaiting manager review. Employees can monitor the live approval state here.

#### 🕳️ Reimbursement Requests Ledger (Empty State)
![Reimbursements Empty State](screenshots/Employee-Reimbursement-Requests-Ledger-Empty-State.png)
> **Under the Hood**: If an employee has logged drafts but never consolidated them into a reimbursement claim, this empty state encourages them to complete the batch submission flow.

---

### 🛡️ 3. Manager Portal: Compliance & Approvals
Managers supervise department budgets, audit individual requests, review receipt attachments, and process single-click approvals.

#### 📊 Manager Approval Dashboard & Budget Cards
![Manager Dashboard](screenshots/Manager-Dashboard-(with-Budget-Utilization-Card-and-pending-requests).png)
> **Under the Hood**: The manager dashboard displays dynamic budget utilization bars for their department (e.g., Sales, Engineering). The backend calculates the sum of all `APPROVED` and `PENDING` reimbursements against the department's monthly budget limit, warning the manager if they are approaching their allocation ceiling.

#### 🔎 Request Detailed Inspection & Discussion Drawer
![Request Inspection Drawer](screenshots/Manager-Request-Inspection-Timeline-Drawer.png)
> **Under the Hood**: Clicking a pending request slides out an interactive inspection drawer. Managers can view receipt previews, verify currency calculations, read audit trails, and write comments. Comments are fetched in real-time via `/api/v1/reimbursements/{id}/comments`, creating a collaborative discussion thread.

#### ✅ Successful Approval Action
![Manager Request Approved](screenshots/manager-req-approved.png)
> **Under the Hood**: Approving a request changes its state to `APPROVED`. Under the hood, this locks the final multi-currency exchange rate, records a transition log in the `ReimbursementTimeline` table, and automatically triggers an audit log detailing who approved the request and the time of approval.

---

### ⚙️ 4. Administrator Console: Auditing & FX Config
Administrators configure departments, manage active exchange rates, and review the immutable system audit trail.

#### 📈 System Analytics & Spend Console
![Admin Analytics](screenshots/admin-dashboard-analytics.png)
> **Under the Hood**: The admin dashboard renders overall company metrics. It groups all expenses by category and department using aggregate SQL queries, rendering SVG analytics charts that show company-wide spending velocity.

#### 🏢 Corporate Department Budgets Configuration
![Admin Departments](screenshots/admin-corporate-departments.png)
> **Under the Hood**: Administrators manage company organizational structures here. They can create new departments, assign department heads (Managers), and set maximum budget thresholds. The frontend updates these via PUT requests, which are immediate validated by Pydantic schemas.

#### 💱 Exchange Rates & FX Configuration Ledger
![Admin FX Rates Ledger](screenshots/Admin-Exchange-Rates-Ledger-(FX-Configuration).png)
> **Under the Hood**: To prevent conversion fraud, the database stores active currency exchange rates. Administrators can update the conversion ratios relative to the base currency (USD). When an expense is submitted, the system captures a snapshot of these active rates, guaranteeing that the ledger's financial calculations remain immutable even if exchange rates fluctuate later.

---

## 🛠️ Technology Stack

The platform is designed around a modern, scalable stack split into distinct frontend and backend boundaries:

*   **Backend (FastAPI & Python 3.11+)**: High-performance asynchronous API framework. 
*   **Database ORM (SQLAlchemy)**: Abstracted database access utilizing Postgres in containerized runs and a local SQLite fallback.
*   **Data Validation (Pydantic v2)**: Strict, fail-fast boundary validation for all input and output schemas.
*   **Frontend (Next.js & TypeScript)**: Structured, type-safe React framework.
*   **Styling (Tailwind CSS & Lucide Icons)**: Modern styling for responsive dashboard layouts.
*   **Testing Suite (Pytest)**: Complete end-to-end integration tests using in-memory database mocks.
*   **DevOps (Docker & Docker Compose)**: Easily containerized and orchestrated setup.

---

## 🗂️ Project Directory Structure

```text
├── backend/
│   ├── app/
│   │   ├── core/           # Security (JWT, bcrypt), configuration, DB seeding, context variables
│   │   ├── models/         # SQLAlchemy models (User, Expense, Reimbursement, AuditLog)
│   │   ├── repositories/   # Data access abstraction layers (UserRepository, ExpenseRepository)
│   │   ├── services/       # Core business logic (Policy, OCR, FX Rate, Auditing)
│   │   ├── schemas/        # Input/Output DTO schemas (Pydantic models)
│   │   ├── routers/        # FastAPI endpoint routers (auth, expenses, admin)
│   │   ├── database.py     # Database engine configuration and session provider
│   │   └── main.py         # App initialization, global CORS, exception handlers
│   ├── tests/              # Pytest configuration and API integration tests
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   └── app/            # Next.js App Router workspace, dashboard layouts, global styles
│   │   └── components/     # Reusable dashboard UI elements
│   ├── Dockerfile
│   ├── package.json
│   └── tailwind.config.js
├── docs/                   # Detailed specifications and engineering logs
│   ├── Architecture.md     # System layers and clean boundaries
│   ├── Database.md         # Database schemas and indexing
│   ├── API.md              # REST API endpoint specifications
│   ├── ERD.md              # Entity-Relationship diagram definitions
│   ├── Decision Log.md     # Architectural log of engineering decisions
│   └── Deployment.md       # Local and Docker container deployment instructions
├── docker-compose.yml      # Multi-container production orchestration
└── README.md               # Visual project documentation
```

---

## 🚀 Quick Start Guide

### 🐳 Method A: Run with Docker Compose (Recommended)
This launches a complete production-grade stack including the Next.js client, FastAPI server, and a PostgreSQL database.

```bash
# Build and run the containers in background
docker compose up --build -d

# Verify containers are online
docker compose ps
```

*   **Frontend Panel**: `http://localhost:3000`
*   **FastAPI Documentation**: `http://localhost:8000/docs`
*   **Postgres Port**: `5432`

---

### 💻 Method B: Run Locally (Without Docker)
For development, you can run the services directly on your machine using Python and Node.js.

#### 1. Start Backend API Server
```bash
cd backend

# Initialize and activate virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
pip install httpx

# Seed the database and start the FastAPI server
python -m app.core.seed
uvicorn app.main:app --reload --port 8000
```

#### 2. Start Frontend Next.js Client
```bash
# Open a new terminal in the project root
cd frontend

# Install package dependencies
npm install

# Start Next.js dev server
npm run dev
```

*   Open your browser to: `http://localhost:3000`

---

## 🔑 Demo Login Credentials

The application seeds role-specific accounts on startup. Use these credentials to test user-specific dashboards:

| Role | Email | Password | Primary Operations |
| :--- | :--- | :--- | :--- |
| **Employee** | `employee@company.com` | `employee123` | Draft expenses, upload receipts, submit requests, chat on timeline. |
| **Manager** | `manager@company.com` | `manager123` | View pending inbox, inspect requests, approve/reject, check budgets. |
| **Admin** | `admin@company.com` | `admin123` | Manage corporate departments/budgets, edit FX rates, view audit logs. |

---

## 🧪 Running Integration Tests

Our comprehensive test suite validates database access, user authentication, currency snapshotting, policy limit violations, and comment updates.

```bash
# Navigate to backend directory and activate venv
cd backend
source venv/bin/activate

# Run pytest suite
PYTHONPATH=. python3 -m pytest tests/ -v -p no:warnings
```

---

## 📖 Deep-Dive Specifications

For deeper details on design decisions and databases, read the dedicated engineering documentation:
*   🗺️ **[System Architecture](docs/Architecture.md)** - Clean boundaries and layered design.
*   🗄️ **[Database Design & Schema](docs/Database.md)** - Tables, columns, and constraint specifications.
*   🔌 **[API Route References](docs/API.md)** - Complete HTTP routes and payload formats.
*   📊 **[Mermaid Relational ERD](docs/ERD.md)** - Visual entity relationships.
*   📓 **[Engineering Decision Log](docs/Decision%20Log.md)** - Architectural choices and trade-offs.
*   🌐 **[Deployment & Scaling Guide](docs/Deployment.md)** - Production, caching, and SSL strategies.
