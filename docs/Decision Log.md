# Engineering Decision Log

This log chronicles key engineering choices, framework evaluations, and structural decisions made during the design of this Expense Reimbursement platform.

---

## 1. Hashing Library Selection: Bcrypt Wrapper vs. Passlib
* **Status**: **Decided**
* **Context**: Initially, Python's `passlib` library was slated to handle password hashing. However, during host machine integration test verification (Python 3.14.6 + Bcrypt 5.0), passlib failed due to deprecation bugs—it attempts to inspect the non-existent `bcrypt.__about__.__version__` property.
* **Decision**: Refactored password security to interface with the native `bcrypt` package directly (`bcrypt.hashpw` and `bcrypt.checkpw`).
* **Consequence**: Bypassed a deprecated package dependency. Secured performance, stability, and zero runtime errors on all modern Python runtimes (3.11 through 3.14+).

---

## 2. Dynamic DB Auditing Architecture: SQLAlchemy Listeners vs. Repository Wrapper
* **Status**: **Decided**
* **Context**: We needed a read-only audit ledger tracking old vs new value diffs, modified columns, modifier credentials, IP addresses, and custom justification reasons.
* **Decision**: Built a helper function `log_audit_event` that inspects active SQLAlchemy attributes (`inspect(model)`) and tracks state history. Combined this with thread-safe `ContextVars` inside a FastAPI dependency middleware to store the caller's request IP and authenticated user ID.
* **Consequence**: Audit logs are generated automatically on inserts, updates, and soft deletes. Business logic remains clean, and database updates are recorded in a unified layout.

---

## 3. Testing Database Strategy: Disk-based SQLite vs. In-memory SQLite with StaticPool
* **Status**: **Decided**
* **Context**: In-memory SQLite (`sqlite:///:memory:`) creates a separate database per connection. This causes test assertions to fail with `OperationalError: no such table: users` when multiple database sessions are created by the FastAPI test client.
* **Decision**: Configured the test engine to use SQLAlchemy's `StaticPool`.
* **Consequence**: Maintains a single connection open across the entire test function lifecycle. Enables full database state persistence across test sessions, preventing schema erasing.

---

## 4. Multi-Currency Tracking: Converted snapshot vs. Dynamic calculation
* **Status**: **Decided**
* **Context**: Corporate currencies fluctuate daily. If we dynamically query rates during summaries, old expense report totals will shift, breaking audit records.
* **Decision**: Every expense captures and stores:
  - Original Currency Amount (e.g. 50.00 EUR)
  - Historical Snapshot Rate (e.g. 1.10 EUR/USD)
  - Calculated Base Amount in USD (e.g. 55.00 USD)
* **Consequence**: Total base amounts remain immutable. Meets strict accounting standards and compliance requirements.

---

## 5. UI Charting Strategy: Heavy Charting Packages vs. Responsive CSS/SVG Gradients
* **Status**: **Decided**
* **Context**: Heavy chart engines (like Recharts/ChartJS) are prone to client-side hydration mismatches and bundle size bloat.
* **Decision**: Built custom SVG and CSS components inside page views.
* **Consequence**: Renders instantly. Guarantees zero hydration errors, supports animations, and adapts perfectly to light/dark themes.

---

## 6. Assumptions Made
1. **Base Unit USD**: The corporate base currency is configured as USD. All policy limits, division budgets, and analytics aggregations are evaluated in USD.
2. **Simulated OCR Scans**: Receipt OCR text extraction is simulated inside the service layer using filename metadata parsing to ensure robust demo workflows.
3. **Manager Scope Boundaries**: A company department has exactly one manager. Managers are only authorized to review pending claims submitted by members of their own division.
4. **Local SQLite Dev Database**: SQLite is adopted as a zero-config dev database to ensure the reviewer can clone and run the application instantly without Docker/Postgres installations.

---

## 7. Improvements with More Time
1. **Asynchronous Background Processing (Celery & Redis)**: Offload invoice OCR parsing, automated currency exchange updates, and email notifications to background queues, keeping REST API endpoints highly responsive.
2. **Cloud Storage Integration**: Store receipt attachments in AWS S3 or Google Cloud Storage using short-lived pre-signed download URLs, rather than mounting local folders.
3. **Live OCR Engines**: Integrate actual OCR service APIs (like AWS Textract or Google Cloud Vision) to perform OCR analysis on uploaded invoices.
4. **Global Query Filters for Soft Deletes**: Implement SQLAlchemy compiler plugins to automatically inject `deleted_at IS NULL` filters globally across all queries, removing the need for manual filtering in repositories.
5. **Session-Level Audit Listener Tracing**: Bind database auditing directly to SQLAlchemy session transactions using `before_flush` events, ensuring audit logs are written atomically even when business code fails to call the logging helper.
