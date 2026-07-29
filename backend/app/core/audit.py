from sqlalchemy import inspect
from backend.app.models.reimbursement import AuditLog
from backend.app.core.context import request_user_id, request_ip, request_reason
import json

def get_model_changes(model) -> tuple[dict, dict]:
    """Inspects SQLAlchemy model for changed attributes and returns old/new value dicts."""
    state = inspect(model)
    old_values = {}
    new_values = {}
    
    # If the record is transient (not yet in DB)
    if state.transient:
        for attr in state.attrs:
            if attr.key not in state.mapper.relationships:
                new_values[attr.key] = attr.value
        return {}, new_values
        
    for attr in state.attrs:
        # Ignore relationship fields
        if attr.key in state.mapper.relationships:
            continue
            
        history = attr.load_history()
        if history.has_changes():
            # history.deleted contains the old value, history.added contains the new value
            old_val = history.deleted[0] if history.deleted else None
            new_val = history.added[0] if history.added else None
            
            old_values[attr.key] = old_val
            new_values[attr.key] = new_val
            
    return old_values, new_values

def log_audit_event(db, action: str, model, reason: str = None):
    """
    Creates an audit log entry for the specified action on the model.
    Retrieves user_id and ip_address from the active request context.
    """
    user_id = request_user_id.get()
    ip_addr = request_ip.get()
    audit_reason = reason or request_reason.get() or getattr(model, "audit_reason", None)
    
    # Fallback to model fields for creator if user_id not in context
    if not user_id and hasattr(model, "created_by"):
        user_id = model.created_by

    old_vals, new_vals = {}, {}
    
    if action == "INSERT":
        # Record all properties except relationships
        state = inspect(model)
        for col in model.__table__.columns:
            new_vals[col.name] = getattr(model, col.name, None)
    elif action == "UPDATE":
        old_vals, new_vals = get_model_changes(model)
        if not old_vals and not new_vals:
            # No changes to audit
            return
    elif action in ("DELETE", "SOFT_DELETE"):
        for col in model.__table__.columns:
            old_vals[col.name] = getattr(model, col.name, None)
            
    # Serialize datetime or float values to JSON-safe formats
    def json_serialize_dict(d: dict) -> dict:
        serialized = {}
        for k, v in d.items():
            if hasattr(v, "isoformat"): # datetime, date
                serialized[k] = v.isoformat()
            else:
                serialized[k] = v
        return serialized

    audit_entry = AuditLog(
        user_id=user_id,
        action=action,
        table_name=model.__tablename__,
        record_id=getattr(model, "id", 0),
        old_values=json_serialize_dict(old_vals),
        new_values=json_serialize_dict(new_vals),
        ip_address=ip_addr,
        reason=audit_reason
    )
    
    db.add(audit_entry)
    db.flush() # ensure ID is populated if needed, without committing the transaction yet
