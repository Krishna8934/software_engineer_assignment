# Database Design & Schema

This platform uses a highly normalized relational schema designed for PostgreSQL. For development convenience and local testing, SQLAlchemy abstracts dialect-specific details so that SQLite can be used as an out-of-the-box fallback.

## Schema ER Diagram Overview

Refer to `ERD.md` for a full visual representation. Below are the details of the database tables.

---

## Table Schemas

### 1. `users`
Represents employees, managers, and system administrators.
- `id` (Integer, Primary Key, Indexed)
- `email` (String, Unique, Indexed, Nullable=False)
- `hashed_password` (String, Nullable=False)
- `full_name` (String, Nullable=False)
- `role` (String, Default="EMPLOYEE", Nullable=False): `EMPLOYEE`, `MANAGER`, or `ADMIN`.
- `department_id` (Integer, Foreign Key pointing to `departments.id`, Nullable=True)
- `is_active` (Boolean, Default=True, Nullable=False)
- `created_at` (DateTime, Default=UTC, Nullable=False)
- `updated_at` (DateTime, Default=UTC, Nullable=False)
- `deleted_at` (DateTime, Nullable=True): Used for soft deletes.

### 2. `departments`
Company departments that allocate budgets and assign managers.
- `id` (Integer, Primary Key, Indexed)
- `name` (String, Unique, Indexed, Nullable=False)
- `code` (String, Unique, Indexed, Nullable=False)
- `budget` (Integer, Default=0, Nullable=False): Represented in USD base units.
- `manager_id` (Integer, Foreign Key pointing to `users.id`, Nullable=True)
- `created_at`, `updated_at`, `deleted_at`

### 3. `currencies`
Supports transaction processing across global regions.
- `id` (Integer, Primary Key, Indexed)
- `code` (String, Unique, Indexed, Nullable=False): E.g., `USD`, `EUR`, `INR`.
- `name` (String, Nullable=False)
- `symbol` (String, Nullable=False)
- `is_base` (Integer, Default=0, Nullable=False): 1 indicates the base currency (USD) to which other transactions are converted.

### 4. `exchange_rates`
A ledger of currency multipliers relative to the base currency.
- `id` (Integer, Primary Key)
- `source_currency` (String, Nullable=False)
- `target_currency` (String, Nullable=False): Typically `USD`.
- `rate` (Float, Nullable=False)
- `effective_date` (Date, Default=Today, Nullable=False)

### 5. `receipts`
Files attached to expenses.
- `id` (Integer, Primary Key)
- `filename` (String, Nullable=False)
- `file_path` (String, Nullable=False): Unique path to disk location.
- `file_size` (Integer, Nullable=False): Size in bytes.
- `mime_type` (String, Nullable=False)
- `ocr_data` (JSON, Nullable=True): Serialized OCR scanned attributes (category, amount, merchant).

### 6. `expenses`
The primary expense line item.
- `id` (Integer, Primary Key, Indexed)
- `title` (String, Nullable=False)
- `description` (String, Nullable=True)
- `category_id` (Integer, Foreign Key to `expense_categories.id`, Nullable=False)
- `amount` (Float, Nullable=False): Original amount in transaction currency.
- `currency_code` (String, Foreign Key to `currencies.code`, Nullable=False)
- `exchange_rate` (Float, Default=1.0, Nullable=False): Snapshot historical exchange rate.
- `base_currency_amount` (Float, Nullable=False): Converted amount in USD (amount * exchange_rate).
- `receipt_id` (Integer, Foreign Key to `receipts.id`, Nullable=True)
- `expense_date` (Date, Nullable=False)
- `status` (String, Default="DRAFT", Nullable=False): `DRAFT`, `SUBMITTED`, `APPROVED`, `REJECTED`.
- `created_by` (Integer, Foreign Key to `users.id`, Nullable=False)
- `updated_by` (Integer, Foreign Key to `users.id`, Nullable=True)
- `reimbursement_id` (Integer, Foreign Key to `reimbursement_requests.id`, Nullable=True)
- `created_at`, `updated_at`, `deleted_at`

### 7. `expense_categories`
Category configuration with optional spending policies.
- `id` (Integer, Primary Key)
- `name` (String, Unique, Indexed, Nullable=False)
- `description` (String, Nullable=True)
- `max_limit` (Float, Nullable=True): Spending policy limit in base currency (USD).

### 8. `reimbursement_requests`
Requests compiling multiple expense records.
- `id` (Integer, Primary Key)
- `title` (String, Nullable=False)
- `description` (String, Nullable=True)
- `status` (String, Default="PENDING", Nullable=False): `PENDING`, `APPROVED`, `REJECTED`.
- `submitter_id` (Integer, Foreign Key to `users.id`, Nullable=False)
- `reviewer_id` (Integer, Foreign Key to `users.id`, Nullable=True)
- `submission_date` (DateTime, Nullable=False)
- `review_date` (DateTime, Nullable=True)
- `base_total_amount` (Float, Default=0.0, Nullable=False)

### 9. `approval_history`
Chronological timeline events for review processes.
- `id` (Integer, Primary Key)
- `request_id` (Integer, Foreign Key to `reimbursement_requests.id`, Nullable=False)
- `reviewer_id` (Integer, Foreign Key to `users.id`, Nullable=False)
- `action` (String, Nullable=False): E.g., `SUBMIT`, `APPROVE`, `REJECT`, `COMMENT`.
- `comment` (String, Nullable=True)
- `ip_address` (String, Nullable=True)

### 10. `comments`
Discussion comments pinned to requests or expenses.
- `id` (Integer, Primary Key)
- `entity_type` (String, Nullable=False): `REIMBURSEMENT` or `EXPENSE`.
- `entity_id` (Integer, Nullable=False): Associated request/expense ID.
- `user_id` (Integer, Foreign Key to `users.id`, Nullable=False)
- `comment_text` (String, Nullable=False)

### 11. `notifications`
In-app and email alert event messages.
- `id` (Integer, Primary Key)
- `user_id` (Integer, Foreign Key to `users.id`, Nullable=False)
- `title` (String, Nullable=False)
- `message` (String, Nullable=False)
- `is_read` (Boolean, Default=False, Nullable=False)
- `notification_type` (String, Nullable=False): `STATUS`, `COMMENT`, `ASSIGNMENT`.

### 12. `audit_logs`
The read-only ledger capturing all modifications.
- `id` (Integer, Primary Key, Indexed)
- `user_id` (Integer, Foreign Key to `users.id`, Nullable=True)
- `action` (String, Nullable=False): `INSERT`, `UPDATE`, `DELETE`, `SOFT_DELETE`.
- `table_name` (String, Nullable=False)
- `record_id` (Integer, Nullable=False)
- `old_values` (JSON, Nullable=True)
- `new_values` (JSON, Nullable=True)
- `ip_address` (String, Nullable=True)
- `reason` (String, Nullable=True)
- `timestamp` (DateTime, Default=UTC, Nullable=False)

---

## Soft Deletes & Auditing Policy

1. **Soft Delete**: Tables that extend `SoftDeleteMixin` retain a `deleted_at` column. Soft-deleted records are never deleted from storage, and queries are filtered by `deleted_at IS NULL` by default.
2. **Audit Trails**: SQLAlchemy changes are automatically logged into `audit_logs` using old/new state delta serialization. Modification reasons and user context are tracked using thread-local request variables.
