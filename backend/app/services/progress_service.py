"""Learning progress tracking, analytics, weak-topic retrieval, and recommendations."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID

from app.core.exceptions import NotFoundError
from app.models.enums import ProgressStatus
from app.repositories.assessment_repo import AssessmentResultRepository
from app.repositories.education_repo import (
    ChapterRepository,
    SubjectRepository,
    TopicRepository,
)
from app.repositories.profile_repo import ProfileRepository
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
    SubjectProgressDetailResponse,
    SubjectProgressSummary,
    TopicMasteryResponse,
    TopicProgressUpdateRequest,
)


class ProgressService:
    """Tracks lesson/topic completion, topic mastery, recommendations, and learning activity."""

    def __init__(self, client: Any) -> None:
        self.client = client
        self.progress = LearningProgressRepository(client)
        self.mastery = TopicMasteryRepository(client)
        self.recommendations = AIRecommendationRepository(client)
        self.activities = UserActivityRepository(client)
        self.results = AssessmentResultRepository(client)
        self.materials = LearningMaterialRepository(client)
        self.profiles = ProfileRepository(client)
        self.subjects = SubjectRepository(client)
        self.chapters = ChapterRepository(client)
        self.topics = TopicRepository(client)

    @staticmethod
    def _resolve_progress_state(status_value: ProgressStatus, completion_percent: float) -> tuple[ProgressStatus, float]:
        is_completed = status_value == ProgressStatus.COMPLETED or completion_percent >= 100.0
        effective_status = ProgressStatus.COMPLETED if is_completed else status_value
        effective_pct = 100.0 if effective_status == ProgressStatus.COMPLETED else completion_percent
        return effective_status, effective_pct

    def update_lesson_progress(
        self,
        student_id: UUID | str,
        material_id: UUID,
        payload: LessonProgressUpdateRequest,
    ) -> LearningProgressResponse:
        material = self.materials.get_or_404(material_id, label="Learning material")
        now_iso = datetime.now(timezone.utc).isoformat()
        effective_status, effective_pct = self._resolve_progress_state(payload.status, payload.completion_percent)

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

    def complete_topic_progress(
        self,
        student_id: UUID | str,
        topic_id: UUID,
        payload: TopicProgressUpdateRequest,
    ) -> LearningProgressResponse:
        topic = self.topics.get_or_404(topic_id, label="Topic")
        if not topic.get("is_active", True):
            raise NotFoundError("Topic not found.")
        chapter_id = topic.get("chapter_id")
        chapter = self.chapters.get_by_id(chapter_id) if chapter_id else None
        subject_id = chapter.get("subject_id") if chapter else None

        now_iso = datetime.now(timezone.utc).isoformat()
        effective_status, effective_pct = self._resolve_progress_state(payload.status, payload.completion_percent)

        saved = self.progress.upsert_topic_progress(
            student_id,
            topic_id,
            {
                "student_id": str(student_id),
                "subject_id": str(subject_id) if subject_id else None,
                "chapter_id": str(chapter_id) if chapter_id else None,
                "topic_id": str(topic_id),
                "material_id": None,
                "status": effective_status.value,
                "completion_percent": effective_pct,
                "time_spent_seconds": payload.time_spent_seconds,
                "last_accessed_at": now_iso,
                "completed_at": now_iso if effective_status == ProgressStatus.COMPLETED else None,
            },
        )
        self.activities.insert_one(
            {
                "user_id": str(student_id),
                "activity_type": "topic_completed" if effective_status == ProgressStatus.COMPLETED else "topic_progressed",
                "entity_type": "topic",
                "entity_id": str(topic_id),
                "metadata": {"completion_percent": effective_pct, "subject_id": subject_id},
            }
        )
        return LearningProgressResponse(**saved)

    def list_lesson_progress(self, student_id: UUID | str) -> List[LearningProgressResponse]:
        rows = [r for r in self.progress.list_for_student(student_id) if r.get("material_id") is not None]
        return [LearningProgressResponse(**row) for row in rows]

    def list_topic_progress(
        self,
        student_id: UUID | str,
        *,
        subject_id: Optional[UUID] = None,
        chapter_id: Optional[UUID] = None,
    ) -> List[LearningProgressResponse]:
        rows = self.progress.list_for_student(student_id, subject_id=subject_id)
        filtered = [r for r in rows if r.get("topic_id") is not None]
        if chapter_id is not None:
            filtered = [r for r in filtered if str(r.get("chapter_id")) == str(chapter_id)]
        return [LearningProgressResponse(**row) for row in filtered]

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

    def _get_student_subjects_map(self, student_id: UUID | str) -> Dict[str, Dict[str, Any]]:
        profile = self.profiles.get_by_id(student_id)
        if not profile or not profile.get("education_level_id"):
            return {}
        rows = self.subjects.list_filtered(
            education_level_id=UUID(str(profile["education_level_id"])),
            board_id=UUID(str(profile["board_id"])) if profile.get("board_id") else None,
            stream_id=UUID(str(profile["stream_id"])) if profile.get("stream_id") else None,
        )
        return {str(s["id"]): s for s in rows}

    def _build_subject_summaries(
        self,
        progress_rows: List[Dict[str, Any]],
        mastery_rows: List[Dict[str, Any]],
        subjects_by_id: Dict[str, Dict[str, Any]],
    ) -> List[SubjectProgressSummary]:
        by_subject: Dict[Optional[str], List[Dict[str, Any]]] = {}
        for sid in subjects_by_id:
            by_subject.setdefault(sid, [])
        for row in progress_rows:
            by_subject.setdefault(row.get("subject_id"), []).append(row)

        mastery_by_subject: Dict[Optional[str], List[Dict[str, Any]]] = {}
        for m in mastery_rows:
            mastery_by_subject.setdefault(m.get("subject_id"), []).append(m)
            if m.get("subject_id"):
                by_subject.setdefault(m.get("subject_id"), [])

        summaries: List[SubjectProgressSummary] = []
        for sid, items in by_subject.items():
            subj_meta = subjects_by_id.get(sid) if sid else None
            if sid and subj_meta is None:
                subj_meta = self.subjects.get_by_id(sid)
            mat_items = [item for item in items if item.get("material_id") is not None]
            topic_items = [item for item in items if item.get("topic_id") is not None]
            completed_materials = sum(
                1 for item in mat_items if item.get("status") == ProgressStatus.COMPLETED.value
            )
            completed_topics = len(
                {str(item["topic_id"]) for item in topic_items if item.get("status") == ProgressStatus.COMPLETED.value}
            )
            tracked_topics = len({str(item["topic_id"]) for item in topic_items})
            avg_pct = (
                round(sum(float(item.get("completion_percent", 0)) for item in items) / len(items), 2)
                if items
                else 0.0
            )
            total_time = sum(int(item.get("time_spent_seconds", 0)) for item in items)
            subj_mastery = mastery_by_subject.get(sid, [])
            weak_cnt = sum(1 for m in subj_mastery if m.get("is_weak_topic"))
            avg_mastery = (
                round(sum(float(m.get("mastery_score", 0)) for m in subj_mastery) / len(subj_mastery), 2)
                if subj_mastery
                else 0.0
            )
            summaries.append(
                SubjectProgressSummary(
                    subject_id=UUID(sid) if sid else None,
                    subject_name=subj_meta.get("name") if subj_meta else None,
                    total_materials_tracked=len(mat_items),
                    completed_materials=completed_materials,
                    total_topics_tracked=tracked_topics,
                    completed_topics=completed_topics,
                    average_completion_percent=avg_pct,
                    total_time_spent_seconds=total_time,
                    weak_topics_count=weak_cnt,
                    average_mastery_score=avg_mastery,
                )
            )
        return summaries

    def list_subject_progress(self, student_id: UUID | str) -> List[SubjectProgressSummary]:
        progress_rows = self.progress.list_for_student(student_id)
        mastery_rows = self.mastery.list_for_student(student_id)
        subjects_by_id = self._get_student_subjects_map(student_id)
        return [
            s
            for s in self._build_subject_summaries(progress_rows, mastery_rows, subjects_by_id)
            if s.subject_id is not None
        ]

    def get_subject_progress_detail(
        self,
        student_id: UUID | str,
        subject_id: UUID,
    ) -> SubjectProgressDetailResponse:
        subject = self.subjects.get_or_404(subject_id, label="Subject")
        if not subject.get("is_active", True):
            raise NotFoundError("Subject not found.")

        progress_rows = self.progress.list_for_student(student_id, subject_id=subject_id)
        mastery_rows = [
            m for m in self.mastery.list_for_student(student_id) if str(m.get("subject_id")) == str(subject_id)
        ]
        summary_list = self._build_subject_summaries(
            progress_rows,
            mastery_rows,
            {str(subject_id): subject},
        )
        summary = summary_list[0]

        chapters = self.chapters.list_by_subject(subject_id, page=1, page_size=100)
        total_topics = 0
        for chap in chapters:
            total_topics += len(self.topics.list_by_chapter(UUID(str(chap["id"])), page=1, page_size=100))

        topic_prog = [LearningProgressResponse(**r) for r in progress_rows if r.get("topic_id") is not None]
        lesson_prog = [LearningProgressResponse(**r) for r in progress_rows if r.get("material_id") is not None]
        return SubjectProgressDetailResponse(
            student_id=UUID(str(student_id)),
            subject_id=subject_id,
            subject_name=subject.get("name", ""),
            summary=summary,
            chapters_count=len(chapters),
            total_topics=total_topics,
            completed_topics=summary.completed_topics,
            topic_progress=topic_prog,
            lesson_progress=lesson_prog,
            topic_mastery=[TopicMasteryResponse(**m) for m in mastery_rows],
        )

    def get_dashboard_progress(
        self,
        student_id: UUID | str,
        *,
        subjects_by_id: Optional[Dict[str, Dict[str, Any]]] = None,
    ) -> StudentProgressDashboardResponse:
        progress_rows = self.progress.list_for_student(student_id)
        mastery_rows = self.mastery.list_for_student(student_id)
        resolved_subjects = subjects_by_id if subjects_by_id is not None else self._get_student_subjects_map(student_id)

        completed_lessons = sum(
            1
            for row in progress_rows
            if row.get("material_id") is not None and row.get("status") == ProgressStatus.COMPLETED.value
        )
        completed_topic_ids = {
            str(row["topic_id"])
            for row in progress_rows
            if row.get("topic_id") is not None and row.get("status") == ProgressStatus.COMPLETED.value
        }
        in_progress_topic_ids = {
            str(row["topic_id"])
            for row in progress_rows
            if row.get("topic_id") is not None
            and row.get("status") == ProgressStatus.IN_PROGRESS.value
            and str(row["topic_id"]) not in completed_topic_ids
        }
        overall_pct = (
            round(
                sum(float(row.get("completion_percent", 0)) for row in progress_rows) / len(progress_rows),
                2,
            )
            if progress_rows
            else 0.0
        )

        subject_summaries = self._build_subject_summaries(progress_rows, mastery_rows, resolved_subjects)
        total_subjects = len({str(s.subject_id) for s in subject_summaries if s.subject_id is not None})

        completed_results = [
            r for r in self.results.list_student_results(student_id) if r.get("status") == "completed"
        ]
        avg_quiz = (
            round(
                sum(float(r.get("score_percent", 0)) for r in completed_results) / len(completed_results),
                2,
            )
            if completed_results
            else 0.0
        )

        weak_topics = [TopicMasteryResponse(**row) for row in mastery_rows if row.get("is_weak_topic")]
        recommendations = self.list_recommendations(student_id)
        recent_activity = [ActivityLogResponse(**row) for row in self.activities.list_for_user(student_id, limit=20)]

        return StudentProgressDashboardResponse(
            student_id=UUID(str(student_id)),
            total_subjects=total_subjects,
            completed_topics_count=len(completed_topic_ids),
            topics_in_progress_count=len(in_progress_topic_ids),
            overall_completion_percent=overall_pct,
            completed_lessons_count=completed_lessons,
            total_assessments_completed=len(completed_results),
            average_quiz_score_percent=avg_quiz,
            subject_summaries=subject_summaries,
            weak_topics=weak_topics,
            recommendations=recommendations,
            recent_activity=recent_activity,
        )
