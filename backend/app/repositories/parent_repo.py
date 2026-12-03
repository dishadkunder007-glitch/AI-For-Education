"""Repositories for parent-child relationships and parental consents."""

from typing import Any, Dict, List, Optional
from uuid import UUID

from app.repositories.base import BaseRepository


class ParentChildRepository(BaseRepository):
    table_name = "parent_child_relationships"

    def get_pair(self, parent_id: UUID | str, student_id: UUID | str) -> Optional[Dict[str, Any]]:
        query = (
            self.client.table(self.table_name)
            .select("*")
            .eq("parent_id", str(parent_id))
            .eq("student_id", str(student_id))
            .limit(1)
        )
        resp = self._execute(query, "fetching parent-child pair")
        rows = resp.data or []
        return rows[0] if rows else None

    def list_for_parent(
        self,
        parent_id: UUID | str,
        *,
        verification_status: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        filters: Dict[str, Any] = {"parent_id": str(parent_id)}
        if verification_status:
            filters["verification_status"] = verification_status
        rows, _ = self.list_rows(filters=filters, order_by="created_at", desc=True, page_size=100)
        return rows

    def list_for_student(self, student_id: UUID | str) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(
            filters={"student_id": str(student_id)},
            order_by="created_at",
            desc=True,
            page_size=50,
        )
        return rows


class ParentConsentRepository(BaseRepository):
    table_name = "parent_consents"

    def list_for_pair(self, parent_id: UUID | str, student_id: UUID | str) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(
            filters={"parent_id": str(parent_id), "student_id": str(student_id)},
            order_by="updated_at",
            desc=True,
            page_size=50,
        )
        return rows

    def upsert_consent(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        query = self.client.table(self.table_name).upsert(
            payload,
            on_conflict="parent_id,student_id,consent_type",
        )
        resp = self._execute(query, "upserting parent consent")
        rows = resp.data or []
        return rows[0] if rows else payload
