"""Repositories for learning progress, topic mastery, recommendations, and activity."""

from typing import Any, Dict, List, Optional
from uuid import UUID

from app.repositories.base import BaseRepository


class LearningProgressRepository(BaseRepository):
    table_name = "learning_progress"

    def list_for_student(
        self,
        student_id: UUID | str,
        *,
        subject_id: Optional[UUID | str] = None,
    ) -> List[Dict[str, Any]]:
        filters: Dict[str, Any] = {"student_id": str(student_id)}
        if subject_id is not None:
            filters["subject_id"] = str(subject_id)
        rows, _ = self.list_rows(
            filters=filters,
            order_by="last_accessed_at",
            desc=True,
            page_size=200,
        )
        return rows

    def upsert_material_progress(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        query = self.client.table(self.table_name).upsert(
            payload,
            on_conflict="student_id,material_id",
        )
        resp = self._execute(query, "upserting learning progress")
        rows = resp.data or []
        return rows[0] if rows else payload

    def upsert_topic_progress(
        self,
        student_id: UUID | str,
        topic_id: UUID | str,
        payload: Dict[str, Any],
    ) -> Dict[str, Any]:
        # Match existing topic-only row (material_id IS NULL) without requiring
        # an ON CONFLICT partial index on pre-005 databases.
        existing_rows, _ = self.list_rows(
            filters={"student_id": str(student_id), "topic_id": str(topic_id)},
            page_size=20,
        )
        topic_only = [row for row in existing_rows if row.get("material_id") is None]
        if topic_only:
            return self.update_by_id(topic_only[0]["id"], payload)
        return self.insert_one(payload)


class TopicMasteryRepository(BaseRepository):
    table_name = "topic_mastery"

    def list_for_student(self, student_id: UUID | str) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(
            filters={"student_id": str(student_id)},
            order_by="mastery_score",
            desc=False,
            page_size=100,
        )
        return rows

    def upsert_mastery(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        query = self.client.table(self.table_name).upsert(
            payload,
            on_conflict="student_id,topic_id",
        )
        resp = self._execute(query, "upserting topic mastery")
        rows = resp.data or []
        return rows[0] if rows else payload


class AIRecommendationRepository(BaseRepository):
    table_name = "ai_recommendations"

    def list_for_student(self, student_id: UUID | str) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(
            filters={"student_id": str(student_id), "is_dismissed": False},
            order_by="priority",
            desc=False,
            page_size=50,
        )
        return rows


class UserActivityRepository(BaseRepository):
    table_name = "user_activity"

    def list_for_user(self, user_id: UUID | str, limit: int = 30) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(
            filters={"user_id": str(user_id)},
            order_by="created_at",
            desc=True,
            page_size=limit,
        )
        return rows


class AITutorInteractionRepository(BaseRepository):
    table_name = "ai_tutor_interactions"

    def list_for_student(self, student_id: UUID | str, limit: int = 20) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(
            filters={"student_id": str(student_id)},
            order_by="created_at",
            desc=True,
            page_size=limit,
        )
        return rows


class ModerationSettingsRepository(BaseRepository):
    table_name = "platform_moderation_settings"

    def list_all(self) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(order_by="setting_key", page_size=50)
        return rows
