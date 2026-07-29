# System Architecture Overview

This Expense Reimbursement Platform is built adhering to the principles of **Clean Architecture** (and DDD-inspired layered boundaries). This enforces strict separation of concerns, decoupling code from specific databases, frameworks, or visual presentation layers, making the system maintainable and highly testable.

## Architectural Layers

```
┌─────────────────────────────────────────────────────────┐
│                    Presentation Layer                   │
│         (FastAPI Routers, Input/Output Schemas)        │
└───────────┬─────────────────────────────────▲───────────┘
            │ Request                         │ Response
            ▼                                 │
┌─────────────────────────────────────────────────────────┐
│                      Service Layer                      │
│             (Business Logic, Policy Checks)            │
└───────────┬─────────────────────────────────▲───────────┘
            │                                 │ Query Results
            ▼                                 │
┌─────────────────────────────────────────────────────────┐
│                    Repository Layer                     │
│         (Data Access Abstraction, Transactions)        │
└───────────┬─────────────────────────────────▲───────────┘
            │ SQL Queries                     │ ORM Entities
            ▼                                 │
┌─────────────────────────────────────────────────────────┐
│                     Database Layer                      │
│             (SQLAlchemy Models, PostgreSQL)             │
└─────────────────────────────────────────────────────────┘
```

### 1. Presentation Layer (Routers & Controllers)
- **Location**: `backend/app/routers/`
- **Responsibilities**: Defines REST endpoints, validates incoming HTTP JSON payloads, serializes outgoing data using Pydantic schemas (DTOs), extracts security credentials, and handles route mappings.
- **Rules**: Absolutely **no business logic** resides here. Controllers simply delegate tasks to the Service layer and return formatted HTTP responses.

### 2. Service Layer (Business Logic)
- **Location**: `backend/app/services/`
- **Responsibilities**: Contains the application core rules and calculations. This includes executing policy limit validations, performing currency exchange rate conversions, checking for duplicate entries, coordinating transaction submissions, and publishing audit logs and notification events.
- **Rules**: Decoupled from the HTTP request context. Services consume repositories via dependency injection.

### 3. Repository Layer (Data Access Abstraction)
- **Location**: `backend/app/repositories/`
- **Responsibilities**: Encapsulates SQL queries and data interactions. Exposes clean interfaces to insert, update, retrieve, or soft-delete database records.
- **Rules**: Hides database implementation details. Performs filtering (such as filtering out soft-deleted records where `deleted_at IS NOT NULL`) so the service layer is unaware of low-level queries.

### 4. Database Layer (Models & Database Schema)
- **Location**: `backend/app/models/` and `backend/app/database.py`
- **Responsibilities**: Defines SQLAlchemy ORM mapped entities, constraints, index fields, and relationships.

---

## Key Cross-Cutting Concerns

- **Auditing Framework**: Handled dynamically using SQLAlchemy model inspectors. Changes to records are recorded automatically, tracking modified columns, old values, new values, modification reasons, and the calling user/IP context which is transported via thread-safe `ContextVars`.
- **Security & Authorization**: Utilizes JWT bearer tokens. Enforces Role-Based Access Control (RBAC) via dependency injection (`RoleChecker`), restricting routes according to Employee, Manager, and Admin clearances.
- **Validation**: Strict boundary validation is enforced at the schema layer using Pydantic types, ensuring negative numbers, future dates, and corrupt inputs are rejected at the edge.
