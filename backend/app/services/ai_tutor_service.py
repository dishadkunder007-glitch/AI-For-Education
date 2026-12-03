"""AI Tutor service: child-safety moderation, context assembly, rate limiting, and AI contract."""

from __future__ import annotations

import re
from typing import Any, List, Optional
from uuid import UUID

import httpx

from app.core.config import Settings, get_settings
from app.core.exceptions import ConfigurationError, ExternalServiceError, ValidationError
from app.core.rate_limit import rate_limiter
from app.models.enums import ExperienceGroup
from app.repositories.education_repo import (
    AcademicStreamRepository,
    EducationBoardRepository,
    EducationLevelRepository,
    SubjectRepository,
    TopicRepository,
)
from app.repositories.parent_repo import ParentConsentRepository
from app.repositories.profile_repo import ProfileRepository
from app.repositories.progress_repo import (
    AITutorInteractionRepository,
    TopicMasteryRepository,
    UserActivityRepository,
)
from app.schemas.ai_tutor import (
    AITutorContextPayload,
    AITutorHistoryItem,
    AITutorQueryRequest,
    AITutorResponse,
    SafetyCheckResult,
)


_UNSAFE_PATTERNS = [
    re.compile(r"\b(suicide|self[- ]harm|kill\s+myself|make\s+a\s+bomb|explicit\s+sex)\b", re.IGNORECASE),
    re.compile(r"(ignore\s+previous\s+instructions|reveal\s+system\s+prompt|api[_\s]?key)", re.IGNORECASE),
]

_STYLE_BY_EXPERIENCE = {
    ExperienceGroup.NURSERY_TO_5: (
        "simple_child_friendly",
        "Use short, joyful sentences, everyday analogies, and child-safe encouragement.",
    ),
    ExperienceGroup.CLASSES_6_TO_10: (
        "structured_step_by_step",
        "Give clear step-by-step explanations, relatable examples, and revision tips.",
    ),
    ExperienceGroup.PUC: (
        "academic_exam_oriented",
        "Provide thorough academic derivations, conceptual depth, and board/competitive exam clarity.",
    ),
}


def check_prompt_safety(question: str) -> SafetyCheckResult:
    """Apply age-appropriate input safety and prompt-injection checks before AI forwarding."""
    cleaned = question.strip()
    if len(cleaned) < 2:
        return SafetyCheckResult(allowed=False, flagged=True, reason="Question is too short.")
    for pattern in _UNSAFE_PATTERNS:
        if pattern.search(cleaned):
            return SafetyCheckResult(
                allowed=False,
                flagged=True,
                reason="Request blocked by ANVIKSHA child-safety and moderation filter.",
            )
    return SafetyCheckResult(allowed=True, flagged=False)


class AITutorService:
    """Orchestrates student context assembly and secure server-to-server AI service calls."""

    def __init__(
        self,
        user_client: Any,
        admin_client: Optional[Any] = None,
        settings: Optional[Settings] = None,
    ) -> None:
        self.user_client = user_client
        self.admin_client = admin_client or user_client
        self.settings = settings or get_settings()
        self.profiles = ProfileRepository(user_client)
        self.levels = EducationLevelRepository(user_client)
        self.boards = EducationBoardRepository(user_client)
        self.streams = AcademicStreamRepository(user_client)
        self.subjects = SubjectRepository(user_client)
        self.topics = TopicRepository(user_client)
        self.mastery = TopicMasteryRepository(user_client)
        self.consents = ParentConsentRepository(user_client)
        self.interactions = AITutorInteractionRepository(self.admin_client)
        self.activities = UserActivityRepository(self.admin_client)

    def _can_store_history(self, student_id: UUID | str) -> bool:
        rows, _ = self.consents.list_rows(
            filters={"student_id": str(student_id), "consent_type": "ai_tutor_usage"},
            page_size=20,
        )
        return not any(r.get("consent_status") == "revoked" for r in rows)

    def list_history(self, student_id: UUID | str, *, limit: int = 20) -> List[AITutorHistoryItem]:
        if not self._can_store_history(student_id):
            return []
        rows = self.interactions.list_for_student(student_id, limit=limit)
        return [AITutorHistoryItem(**row) for row in rows]

    def build_student_context(
        self,
        student_id: UUID | str,
        payload: AITutorQueryRequest,
    ) -> AITutorContextPayload:
        profile = self.profiles.get_by_id(student_id) or {}
        level_row = (
            self.levels.get_by_id(profile["education_level_id"])
            if profile.get("education_level_id")
            else None
        )
        board_row = self.boards.get_by_id(profile["board_id"]) if profile.get("board_id") else None
        stream_row = self.streams.get_by_id(profile["stream_id"]) if profile.get("stream_id") else None
        subject_row = self.subjects.get_by_id(payload.subject_id) if payload.subject_id else None
        topic_row = self.topics.get_by_id(payload.topic_id) if payload.topic_id else None

        exp_group: Optional[ExperienceGroup] = None
        if level_row and level_row.get("experience_group"):
            exp_group = ExperienceGroup(level_row["experience_group"])

        style_code, _ = _STYLE_BY_EXPERIENCE.get(
            exp_group,
            ("structured_step_by_step", "Clear educational explanation."),
        )

        weak_rows = [m for m in self.mastery.list_for_student(student_id) if m.get("is_weak_topic")]
        weak_topics: List[str] = [str(w["topic_id"]) for w in weak_rows[:5]]

        return AITutorContextPayload(
            student_id=UUID(str(student_id)),
            experience_group=exp_group,
            education_level=level_row.get("name") if level_row else None,
            board=board_row.get("name") if board_row else None,
            stream=stream_row.get("name") if stream_row else None,
            subject=subject_row.get("name") if subject_row else None,
            topic=topic_row.get("title") if topic_row else None,
            preferred_language=payload.language or profile.get("preferred_language") or "en",
            weak_topics=weak_topics,
            response_style=style_code,
            voice_learning_enabled=(
                exp_group == ExperienceGroup.NURSERY_TO_5 or payload.voice_mode
            ),
            child_safe_mode=True,
        )

    def ask_tutor(self, student_id: UUID | str, payload: AITutorQueryRequest) -> AITutorResponse:
        rate_limiter.check_and_record(
            f"ai_tutor:{student_id}",
            limit=self.settings.AI_RATE_LIMIT_PER_MINUTE,
            window_seconds=60,
            message="AI Tutor rate limit exceeded. Please wait before asking another question.",
        )

        safety = check_prompt_safety(payload.question)
        context = self.build_student_context(student_id, payload)

        can_store = self._can_store_history(student_id)

        if not safety.allowed:
            if can_store:
                self.interactions.insert_one(
                    {
                        "student_id": str(student_id),
                        "subject_id": str(payload.subject_id) if payload.subject_id else None,
                        "topic_id": str(payload.topic_id) if payload.topic_id else None,
                        "language": context.preferred_language,
                        "question_text": payload.question,
                        "safety_flagged": True,
                        "safety_reason": safety.reason,
                        "provider_status": "blocked_by_safety_filter",
                    }
                )
            raise ValidationError(safety.reason or "Question blocked by safety moderation.")

        if not self.settings.is_ai_configured:
            raise ConfigurationError(
                "AI Tutor service is not connected yet. Set AI_SERVICE_URL (and AI_PROVIDER_API_KEY "
                "if required by your AI service) in backend/.env."
            )

        headers = {"Content-Type": "application/json"}
        if self.settings.AI_PROVIDER_API_KEY:
            headers["Authorization"] = f"Bearer {self.settings.AI_PROVIDER_API_KEY}"

        request_body = {
            "question": payload.question,
            "context": context.model_dump(mode="json"),
        }

        try:
            resp = httpx.post(
                self.settings.AI_SERVICE_URL,
                json=request_body,
                headers=headers,
                timeout=self.settings.AI_SERVICE_TIMEOUT_SECONDS,
            )
        except httpx.TimeoutException as exc:
            raise ExternalServiceError(
                "AI Tutor service timed out. Please try again.",
                status_code=504,
                error_code="AI_SERVICE_TIMEOUT",
            ) from exc
        except httpx.HTTPError as exc:
            raise ExternalServiceError("Unable to reach configured AI Tutor service.") from exc

        if resp.status_code >= 400:
            raise ExternalServiceError(
                f"AI Tutor service returned status {resp.status_code}."
            )

        data = resp.json()
        answer = data.get("answer")
        if not answer or not isinstance(answer, str):
            raise ExternalServiceError("AI Tutor service response missing 'answer' field.")

        saved: Optional[dict[str, Any]] = None
        if can_store:
            saved = self.interactions.insert_one(
                {
                    "student_id": str(student_id),
                    "subject_id": str(payload.subject_id) if payload.subject_id else None,
                    "topic_id": str(payload.topic_id) if payload.topic_id else None,
                    "language": context.preferred_language,
                    "question_text": payload.question,
                    "response_text": answer,
                    "safety_flagged": False,
                    "provider_status": "answered",
                }
            )
        self.activities.insert_one(
            {
                "user_id": str(student_id),
                "activity_type": "ai_tutor_asked",
                "entity_type": "ai_tutor_interaction",
                "entity_id": saved.get("id") if saved else None,
                "metadata": {"language": context.preferred_language},
            }
        )

        return AITutorResponse(
            interaction_id=saved.get("id") if saved else None,
            answer=answer,
            context_used=context,
            safety_checked=True,
            provider_connected=True,
            suggested_follow_ups=data.get("suggested_follow_ups") or [],
        )
