import os
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "Enterprise Expense Reimbursement Platform"
    API_V1_STR: str = "/api/v1"
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "super_secret_key_change_me_in_production_1234567890")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day
    
    # Database
    # Standard postgres URL fallback to SQLite for local development & testing on system
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "sqlite:////Users/krishnamishra/Desktop/software_engineer_assignment/backend/reimbursements.db"
    )
    
    # Uploads
    UPLOAD_DIR: str = "/Users/krishnamishra/Desktop/software_engineer_assignment/backend/uploads"
    MAX_FILE_SIZE_MB: int = 5
    
    # Multi-Currency Base
    BASE_CURRENCY: str = "USD"

    class Config:
        case_sensitive = True

settings = Settings()

# Ensure upload directory exists
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
