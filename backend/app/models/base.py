from datetime import datetime
from sqlalchemy import Column, DateTime, Integer
from backend.app.database import Base

class SoftDeleteMixin:
    deleted_at = Column(DateTime, nullable=True)

    def soft_delete(self, db_session):
        self.deleted_at = datetime.utcnow()
        db_session.add(self)
        db_session.commit()

class AuditMixin:
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
