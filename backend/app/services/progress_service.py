"""Learning progress tracking, analytics, weak-topic retrieval, and recommendations."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID

from app.models.enums import ProgressStatus
from app.repositories.assessment_repo import AssessmentResultRepository
from app.repositories.progress_repo import (
    AIRecommendationRepository,
    LearningProgressRepository,
    TopicMasteryRepository,
    UserActivityRepository,
)
from app.repositories.resource_repo import LearningMaterialRepository
from app.schemas.progress import (
    AIRecommendationResponse,
    ActivityLogCreateRequest,
    ActivityLogResponse,
    LearningProgressResponse,
    LessonProgressUpdateRequest,
    StudentProgressDashboardResponse,
    SubjectProgressSummary,
    TopicMasteryResponse,
)


class ProgressService:
    """Tracks lesson completion, topic mastery, recommendations, and learning activity."""

    def __init__(self, client: Any) -> None:
        self.client = client
        self.progress = LearningProgressRepository(client)
        self.mastery = TopicMasteryRepository(client)
        self.recommendations = AIRecommendationRepository(client)
        self.activities = UserActivityRepository(client)
        self.results = AssessmentResultRepository(client)
        self.materials = LearningMaterialRepository(client)

    def update_lesson_progress(
        self,
        student_id: UUID | str,
        material_id: UUID,
        payload: LessonProgressUpdateRequest,
    ) -> LearningProgressResponse:
        material = self.materials.get_or_404(material_id, label="Learning material")
        now_iso = datetime.now(timezone.utc).isoformat()
        is_completed = payload.status == ProgressStatus.COMPLETED or payload.completion_percent >= 100.0
        effective_status = ProgressStatus.COMPLETED if is_completed else payload.status
        effective_pct = 100.0 if effective_status == ProgressStatus.COMPLETED else payload.completion_percent

        saved = self.progress.upsert_material_progress(
            {
                "student_id": str(student_id),
                "subject_id": str(payload.subject_id) if payload.subject_id else material.get("subject_id"),
                "chapter_id": str(payload.chapter_id) if payload.chapter_id else material.get("chapter_id"),
                "topic_id": str(payload.topic_id) if payload.topic_id else material.get("topic_id"),
                "material_id": str(material_id),
                "status": effective_status.value,
                "completion_percent": effective_pct,
                "time_spent_seconds": payload.time_spent_seconds,
                "last_accessed_at": now_iso,
                "completed_at": now_iso if effective_status == ProgressStatus.COMPLETED else None,
            }
        )
        self.activities.insert_one(
            {
                "user_id": str(student_id),
                "activity_type": "lesson_completed" if effective_status == ProgressStatus.COMPLETED else "lesson_progressed",
                "entity_type": "learning_material",
                "entity_id": str(material_id),
                "metadata": {"completion_percent": effective_pct},
            }
        )
        return LearningProgressResponse(**saved)

    def list_lesson_progress(self, student_id: UUID | str) -> List[LearningProgressResponse]:
        return [LearningProgressResponse(**row) for row in self.progress.list_for_student(student_id)]

    def get_weak_topics(self, student_id: UUID | str) -> List[TopicMasteryResponse]:
        rows = self.mastery.list_for_student(student_id)
        return [TopicMasteryResponse(**row) for row in rows if row.get("is_weak_topic")]

    def get_all_topic_mastery(self, student_id: UUID | str) -> List[TopicMasteryResponse]:
        return [TopicMasteryResponse(**row) for row in self.mastery.list_for_student(student_id)]

    def list_recommendations(self, student_id: UUID | str) -> List[AIRecommendationResponse]:
        return [AIRecommendationResponse(**row) for row in self.recommendations.list_for_student(student_id)]

    def log_activity(self, user_id: UUID | str, payload: ActivityLogCreateRequest) -> ActivityLogResponse:
        saved = self.activities.insert_one(
            {
                "user_id": str(user_id),
                "activity_type": payload.activity_type,
                "entity_type": payload.entity_type,
                "entity_id": str(payload.entity_id) if payload.entity_id else None,
                "metadata": payload.metadata,
            }
        )
        return ActivityLogResponse(**saved)

    def get_dashboard_progress(self, student_id: UUID | str) -> StudentProgressDashboardResponse:
        progress_rows = self.progress.list_for_student(student_id)
        completed_lessons = sum(
            1 for row in progress_rows if row.get("status") == ProgressStatus.COMPLETED.value
        )
        overall_pct = (
            round(
                sum(float(row.get("completion_percent", 0)) for row in progress_rows)
                / len(progress_rows),
                2,
            )
            if progress_rows
            else 0.0
        )

        # Subject-wise rollup
        by_subject: Dict[Optional[str], List[Dict[str, Any]]] = {}
        for row in progress_rows:
            by_subject.setdefault(row.get("subject_id"), []).append(row)

        subject_summaries: List[SubjectProgressSummary] = []
        for sid, items in by_subject.items():
            completed_in_subj = sum(
                1 for item in items if item.get("status") == ProgressStatus.COMPLETED.value
            )
            avg_pct = round(
                sum(float(item.get("completion_percent", 0)) for item in items) / len(items),
                2,
            )
            total_time = sum(int(item.get("time_spent_seconds", 0)) for item in items)
            subject_summaries.append(
                SubjectProgressSummary(
                    subject_id=UUID(sid) if sid else None,
                    total_materials_tracked=len(items),
                    completed_materials=completed_in_subj,
                    average_completion_percent=avg_pct,
                    total_time_spent_seconds=total_time,
                )
            )

        completed_results = [
            r for r in self.results.list_student_results(student_id) if r.get("status") == "completed"
        ]
        avg_quiz = (
            round(
                sum(float(r.get("score_percent", 0)) for r in completed_results)
                / len(completed_results),
                2,
            )
            if completed_results
            else 0.0
        )

        weak_topics = self.get_weak_topics(student_id)
        recommendations = self.list_recommendations(student_id)
        recent_activity = [ActivityLogResponse(**row) for row in self.activities.list_for_user(student_id, limit=20)]

        return StudentProgressDashboardResponse(
            student_id=UUID(str(student_id)),
            overall_completion_percent=overall_pct,
            completed_lessons_count=completed_lessons,
            total_assessments_completed=len(completed_results),
            average_quiz_score_percent=avg_quiz,
            subject_summaries=subject_summaries,
            weak_topics=weak_topics,
            recommendations=recommendations,
            recent_activity=recent_activity,
        )
