"""Repository for user profiles."""

from typing import Any, Dict, List, Optional, Tuple
from uuid import UUID

from app.repositories.base import BaseRepository


class ProfileRepository(BaseRepository):
    table_name = "profiles"

    def get_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        query = (
            self.client.table(self.table_name)
            .select("*")
            .eq("email", email.strip().lower())
            .limit(1)
        )
        resp = self._execute(query, "fetching profile by email")
        rows = resp.data or []
        return rows[0] if rows else None

    def upsert_profile(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        query = self.client.table(self.table_name).upsert(payload, on_conflict="id")
        resp = self._execute(query, "upserting profile")
        rows = resp.data or []
        return rows[0] if rows else payload

    def list_users(
        self,
        *,
        role: Optional[str] = None,
        account_status: Optional[str] = None,
        search: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[Dict[str, Any]], Optional[int]]:
        filters: Dict[str, Any] = {}
        if role:
            filters["role"] = role
        if account_status:
            filters["account_status"] = account_status
        ilike = {"full_name": search} if search else None
        return self.list_rows(
            filters=filters,
            ilike_filters=ilike,
            order_by="created_at",
            desc=True,
            page=page,
            page_size=page_size,
            count_exact=True,
        )

    def get_by_ids(self, ids: List[str | UUID]) -> List[Dict[str, Any]]:
        if not ids:
            return []
        str_ids = [str(item) for item in ids]
        query = self.client.table(self.table_name).select("*").in_("id", str_ids)
        resp = self._execute(query, "fetching profiles by ids")
        return list(resp.data or [])
