# Enterprise Expense Reimbursement Platform

Welcome to the **Expense Reimbursement and Auditing Platform**—a production-grade corporate SaaS product built with clean architecture, strict policy enforcement, historical multi-currency conversions, and a comprehensive audit trail.

---

## 🌟 Key Product Features

- **Clean Architecture & Separation of Concerns**: Clean boundaries dividing Presentation (Routers), Services (Business Logic), Repositories (Data Access), Models (DB), and DTOs (Pydantic).
- **Dynamic DB Auditing Framework**: Automatic logging of insert, update, delete, and soft-delete actions. Captures old/new JSON diffs, calling user, justification reason, and client IP address.
- **Historical Multi-Currency Conversions**: Fully supports multi-currency expenses (USD, EUR, GBP, INR). Converts original currency to base currency (USD) using snapshot historical exchange rates, ensuring ledger totals are immutable.
- **Corporate Spending Policies**: Automatically checks spending limits per category on expense entry (e.g. Travel max limit, Meals cap) and blocks violations at the API edge.
- **Simulated Receipt OCR**: Drag-and-drop receipt file attachments. Filename parsing simulates OCR extraction, auto-filling expense title, category, and amounts.
- **Timeline & Discussion comments**: Users and managers can hold discussions directly on reimbursement requests. A timeline records the lifecycle of transitions.
- **Bulk Approval Workflows**: Managers can select and approve multiple pending department requests with a single click.
- **Vibrant SaaS Admin Dashboard**: Beautiful light/dark mode responsive UI featuring SVG charts, data grids, filtering, and company budget utilization progress bars.
- **100% Passing Integration Test Suite**: Mocked SQLite in-memory database with `StaticPool` to ensure connection persistence and clean isolation.

---

## 🛠️ Technology Stack

- **Backend**: FastAPI (Python), SQLAlchemy (ORM), Pydantic (Validation), JWT (Authentication), Bcrypt (Direct hashing).
- **Frontend**: Next.js (React), TypeScript, Tailwind CSS, Lucide Icons.
- **Database**: PostgreSQL (Postgres container for Docker Compose, SQLite fallback for local running).
- **Deployment**: Docker, Docker Compose.

---

## 📁 Project Directory Structure

```text
├── backend/
│   ├── app/
│   │   ├── core/           # Security, config, context variables, auditing helpers
│   │   ├── models/         # SQLAlchemy models (User, Expense, Reimbursement)
│   │   ├── repositories/   # DB query abstraction (users, expenses, requests)
│   │   ├── services/       # Core business logic, OCR, validations
│   │   ├── schemas/        # Input/Output DTO models (Pydantic)
│   │   ├── routers/        # Presentation controller endpoints (FastAPI routers)
│   │   ├── database.py     # Database engine & session maker
│   │   └── main.py         # App initializations, CORS, error handlers
│   ├── tests/              # Pytest configuration and API integration tests
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   └── app/            # Next.js workspace routes, components, global styles
│   │   └── components/     # UI components
│   ├── Dockerfile
│   ├── package.json
│   └── tailwind.config.js
├── docs/                   # Detail specifications and engineering logs
│   ├── Architecture.md
│   ├── Database.md
│   ├── API.md
│   ├── ERD.md
│   ├── Decision Log.md
│   └── Deployment.md
├── docker-compose.yml
└── README.md
```

---

## 🚀 Quick Start Guide

### 🐳 Run using Docker Compose (Recommended)
Verify Docker is running and execute:
```bash
docker compose up --build
```
- Open `http://localhost:3000` to view the Next.js Frontend Dashboard.
- Open `http://localhost:8000/docs` to view the FastAPI Swagger API Docs.

### 💻 Run Locally (Without Docker)
Refer to the step-by-step local running guide in [Deployment.md](file:///Users/krishnamishra/Desktop/software_engineer_assignment/docs/Deployment.md).

---

## 🔑 Demo Login Credentials

The application automatically seeds three role-specific users on startup for immediate demonstration:

| Role | Email | Password | Operations |
| :--- | :--- | :--- | :--- |
| **Employee** | `employee@company.com` | `employee123` | Log expenses, upload receipts, submit request, add comments. |
| **Manager** | `manager@company.com` | `manager123` | Review inbox, approve/reject requests, department stats. |
| **Admin** | `admin@company.com` | `admin123` | Configure departments/budgets, FX rates, system audit trail. |

---

## 🧪 Running Integration Tests
Execute the test suite in the virtual environment:
```bash
# Setup virtual environment
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
pip install httpx
cd ..

# Run Pytest with PYTHONPATH set
PYTHONPATH=. python3 -m pytest backend/tests -v -p no:warnings
```

---

## 📖 Deep-Dive Specifications

To inspect design decisions, please review our documentation:
- 🗺️ **[System Architecture](file:///Users/krishnamishra/Desktop/software_engineer_assignment/docs/Architecture.md)**
- 🗄️ **[Database Design & Schema](file:///Users/krishnamishra/Desktop/software_engineer_assignment/docs/Database.md)**
- 🔌 **[API Route References](file:///Users/krishnamishra/Desktop/software_engineer_assignment/docs/API.md)**
- 📊 **[Mermaid Relational ERD](file:///Users/krishnamishra/Desktop/software_engineer_assignment/docs/ERD.md)**
- 📓 **[Engineering Decision Log](file:///Users/krishnamishra/Desktop/software_engineer_assignment/docs/Decision%20Log.md)**
- 🌐 **[Deployment & Scaling Guide](file:///Users/krishnamishra/Desktop/software_engineer_assignment/docs/Deployment.md)**
