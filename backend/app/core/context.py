from contextvars import ContextVar
from typing import Optional

request_user_id: ContextVar[Optional[int]] = ContextVar("request_user_id", default=None)
request_ip: ContextVar[Optional[str]] = ContextVar("request_ip", default=None)
request_reason: ContextVar[Optional[str]] = ContextVar("request_reason", default=None)
