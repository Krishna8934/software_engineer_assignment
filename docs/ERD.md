# Entity-Relationship Diagram (ERD)

This document contains a visual relational mapping of the database structure using standard Mermaid syntax.

```mermaid
erDiagram
    users {
        int id PK
        string email UK
        string hashed_password
        string full_name
        string role
        int department_id FK
        boolean is_active
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    departments {
        int id PK
        string name UK
        string code UK
        int budget
        int manager_id FK
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    currencies {
        int id PK
        string code UK
        string name
        string symbol
        int is_base
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    exchange_rates {
        int id PK
        string source_currency FK
        string target_currency FK
        float rate
        date effective_date
    }

    receipts {
        int id PK
        string filename
        string file_path
        int file_size
        string mime_type
        json ocr_data
        datetime uploaded_at
        datetime deleted_at
    }

    expense_categories {
        int id PK
        string name UK
        string description
        float max_limit
    }

    expenses {
        int id PK
        string title
        string description
        int category_id FK
        float amount
        string currency_code FK
        float exchange_rate
        float base_currency_amount
        int receipt_id FK
        date expense_date
        string status
        int created_by FK
        int updated_by FK
        int reimbursement_id FK
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    reimbursement_requests {
        int id PK
        string title
        string description
        string status
        int submitter_id FK
        int reviewer_id FK
        datetime submission_date
        datetime review_date
        float base_total_amount
    }

    approval_history {
        int id PK
        int request_id FK
        int reviewer_id FK
        string action
        string comment
        string ip_address
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    comments {
        int id PK
        string entity_type
        int entity_id
        int user_id FK
        string comment_text
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    notifications {
        int id PK
        int user_id FK
        string title
        string message
        boolean is_read
        string notification_type
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    audit_logs {
        int id PK
        int user_id FK
        string action
        string table_name
        int record_id
        json old_values
        json new_values
        string ip_address
        string reason
        datetime timestamp
    }

    departments ||--o{ users : "employees"
    users ||--o{ departments : "manages"
    users ||--o{ expenses : "logs"
    currencies ||--o{ exchange_rates : "rates"
    currencies ||--o{ expenses : "currency"
    receipts ||--o| expenses : "attached_to"
    expense_categories ||--o{ expenses : "categorizes"
    reimbursement_requests ||--o{ expenses : "compiles"
    users ||--o{ reimbursement_requests : "submits"
    reimbursement_requests ||--o{ approval_history : "logs_stages"
    users ||--o{ approval_history : "reviews"
    users ||--o{ comments : "adds"
    users ||--o{ notifications : "receives"
    users ||--o{ audit_logs : "triggers"
```
