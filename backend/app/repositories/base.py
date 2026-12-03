"""Shared PostgREST repository base with consistent error mapping and pagination."""

from __future__ import annotations

from typing import Any, Dict, List, Optional, Tuple
from uuid import UUID

from app.core.exceptions import (
    AuthorizationError,
    ConflictError,
    ExternalServiceError,
    NotFoundError,
    ValidationError,
)


def translate_db_error(exc: Exception, operation: str = "database operation") -> ExternalServiceError | ConflictError | ValidationError | AuthorizationError:
    """Translate PostgreSQL / PostgREST error codes into safe API exceptions without leaking secrets."""
    code = str(getattr(exc, "code", "") or "")
    msg = str(getattr(exc, "message", "") or str(exc))

    if code == "23505" or "duplicate key" in msg.lower():
        return ConflictError("A matching record already exists.")
    if code in {"23503", "23502", "23514", "22P02"}:
        return ValidationError("Invalid or incomplete relational reference or field value.")
    if code == "42501" or "row-level security" in msg.lower() or "unauthorized" in msg.lower():
        return AuthorizationError("Database security policy denied this operation.")
    return ExternalServiceError(f"Database error during {operation}.")


class BaseRepository:
    """Shared Supabase table helper to eliminate repetitive query and error handling."""

    table_name: str = ""

    def __init__(self, client: Any) -> None:
        self.client = client

    @staticmethod
    def _str_id(value: str | UUID) -> str:
        return str(value)

    def _execute(self, query: Any, operation: str) -> Any:
        try:
            return query.execute()
        except (ConflictError, ValidationError, AuthorizationError, NotFoundError):
            raise
        except Exception as exc:
            raise translate_db_error(exc, operation=operation) from exc

    def list_rows(
        self,
        *,
        filters: Optional[Dict[str, Any]] = None,
        ilike_filters: Optional[Dict[str, str]] = None,
        order_by: Optional[str] = None,
        desc: bool = False,
        page: int = 1,
        page_size: int = 50,
        columns: str = "*",
        count_exact: bool = False,
    ) -> Tuple[List[Dict[str, Any]], Optional[int]]:
        count_mode = "exact" if count_exact else None
        query = self.client.table(self.table_name).select(columns, count=count_mode)
        if filters:
            for col, val in filters.items():
                if val is not None:
                    query = query.eq(col, str(val) if isinstance(val, UUID) else val)
        if ilike_filters:
            for col, pattern in ilike_filters.items():
                if pattern:
                    query = query.ilike(col, f"%{pattern}%")
        if order_by:
            query = query.order(order_by, desc=desc)
        offset = (page - 1) * page_size
        query = query.range(offset, offset + page_size - 1)
        resp = self._execute(query, f"listing {self.table_name}")
        return list(resp.data or []), getattr(resp, "count", None)

    def get_by_id(self, record_id: str | UUID, *, columns: str = "*") -> Optional[Dict[str, Any]]:
        query = (
            self.client.table(self.table_name)
            .select(columns)
            .eq("id", self._str_id(record_id))
            .limit(1)
        )
        resp = self._execute(query, f"fetching {self.table_name}")
        rows = resp.data or []
        return rows[0] if rows else None

    def get_or_404(self, record_id: str | UUID, label: str = "Record") -> Dict[str, Any]:
        row = self.get_by_id(record_id)
        if not row:
            raise NotFoundError(f"{label} not found.")
        return row

    def insert_one(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        query = self.client.table(self.table_name).insert(payload)
        resp = self._execute(query, f"inserting into {self.table_name}")
        rows = resp.data or []
        if not rows:
            raise ExternalServiceError(f"Insert into {self.table_name} returned no data.")
        return rows[0]

    def update_by_id(self, record_id: str | UUID, payload: Dict[str, Any]) -> Dict[str, Any]:
        query = (
            self.client.table(self.table_name)
            .update(payload)
            .eq("id", self._str_id(record_id))
        )
        resp = self._execute(query, f"updating {self.table_name}")
        rows = resp.data or []
        if not rows:
            raise NotFoundError(f"Record not found or not permitted to update in {self.table_name}.")
        return rows[0]

    def delete_by_id(self, record_id: str | UUID) -> bool:
        query = self.client.table(self.table_name).delete().eq("id", self._str_id(record_id))
        resp = self._execute(query, f"deleting from {self.table_name}")
        return bool(resp.data)
