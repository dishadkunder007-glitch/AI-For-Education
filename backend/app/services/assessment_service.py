"""Assessment, quiz, server-side scoring, and weak-topic update service."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
from uuid import UUID

from app.core.exceptions import AuthorizationError, ConflictError, NotFoundError, ValidationError
from app.models.enums import ExperienceGroup, PublicationStatus, QuestionType, QuizLevel, QuizMode, UserRole
from app.repositories.assessment_repo import (
    AnswerOptionRepository,
    AssessmentRepository,
    AssessmentResultRepository,
    QuestionRepository,
    StudentAnswerRepository,
)
from app.repositories.education_repo import EducationLevelRepository
from app.repositories.progress_repo import (
    AIRecommendationRepository,
    TopicMasteryRepository,
    UserActivityRepository,
)
from app.schemas.assessment import (
    AnswerOptionPublicResponse,
    AssessmentAttemptStartResponse,
    AssessmentCreateRequest,
    AssessmentResponse,
    AssessmentResultResponse,
    AssessmentSubmitRequest,
    QuestionAdminResponse,
    QuestionCreate,
    QuestionGradedFeedback,
    QuestionPublicResponse,
)


class AssessmentService:
    """Handles quizzes, question retrieval without answer leaks, and server-side evaluation."""

    def __init__(self, user_client: Any, admin_client: Optional[Any] = None) -> None:
        self.user_client = user_client
        self.admin_client = admin_client or user_client
        self.levels = EducationLevelRepository(user_client)
        self.assessments = AssessmentRepository(user_client)
        self.admin_assessments = AssessmentRepository(self.admin_client)
        self.questions = QuestionRepository(self.admin_client)
        self.options = AnswerOptionRepository(self.admin_client)
        self.results = AssessmentResultRepository(self.admin_client)
        self.answers = StudentAnswerRepository(self.admin_client)
        self.mastery = TopicMasteryRepository(self.admin_client)
        self.recommendations = AIRecommendationRepository(self.admin_client)
        self.activities = UserActivityRepository(self.admin_client)

    def list_assessments(
        self,
        *,
        viewer_role: Optional[UserRole] = None,
        education_level_id: Optional[UUID] = None,
        experience_group: Optional[ExperienceGroup] = None,
        board_id: Optional[UUID] = None,
        stream_id: Optional[UUID] = None,
        subject_id: Optional[UUID] = None,
        chapter_id: Optional[UUID] = None,
        topic_id: Optional[UUID] = None,
        quiz_level: Optional[QuizLevel] = None,
        quiz_mode: Optional[QuizMode] = None,
        is_mock_exam: Optional[bool] = None,
        publication_status: Optional[PublicationStatus] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[AssessmentResponse], Optional[int]]:
        effective_status: Optional[str] = PublicationStatus.PUBLISHED.value
        if viewer_role == UserRole.ADMIN:
            effective_status = publication_status.value if publication_status else None

        level_ids: Optional[List[str]] = None
        if experience_group is not None:
            level_ids = [
                str(lvl["id"])
                for lvl in self.levels.list_active(experience_group.value, page=1, page_size=100)
            ]
            if education_level_id and str(education_level_id) not in level_ids:
                return [], 0

        rows, total = self.assessments.list_filtered(
            education_level_id=education_level_id,
            education_level_ids=level_ids,
            board_id=board_id,
            stream_id=stream_id,
            subject_id=subject_id,
            chapter_id=chapter_id,
            topic_id=topic_id,
            quiz_level=quiz_level.value if quiz_level else None,
            quiz_mode=quiz_mode.value if quiz_mode else None,
            is_mock_exam=is_mock_exam,
            publication_status=effective_status,
            page=page,
            page_size=page_size,
        )
        return [AssessmentResponse(**row) for row in rows], total

    def get_assessment(self, assessment_id: UUID, *, viewer_role: Optional[UserRole] = None) -> AssessmentResponse:
        row = self.assessments.get_or_404(assessment_id, label="Assessment")
        if viewer_role != UserRole.ADMIN and row.get("publication_status") != PublicationStatus.PUBLISHED.value:
            raise NotFoundError("Assessment not found.")
        return AssessmentResponse(**row)

    def get_questions_for_student(self, assessment_id: UUID) -> List[QuestionPublicResponse]:
        """Return questions and options with answer keys strictly stripped."""
        assessment = self.assessments.get_or_404(assessment_id, label="Assessment")
        if assessment.get("publication_status") != PublicationStatus.PUBLISHED.value:
            raise NotFoundError("Assessment not found.")

        q_rows = self.questions.list_for_assessment(assessment_id)
        q_ids = [q["id"] for q in q_rows]
        opt_rows = self.options.list_for_question_ids(q_ids)

        opts_by_q: Dict[str, List[AnswerOptionPublicResponse]] = {}
        for opt in opt_rows:
            opts_by_q.setdefault(opt["question_id"], []).append(
                AnswerOptionPublicResponse(
                    id=opt["id"],
                    question_id=opt["question_id"],
                    option_order=opt["option_order"],
                    option_text=opt["option_text"],
                )
            )

        return [
            QuestionPublicResponse(
                id=q["id"],
                assessment_id=q["assessment_id"],
                topic_id=q.get("topic_id"),
                question_order=q["question_order"],
                question_type=QuestionType(q["question_type"]),
                prompt=q["prompt"],
                points=float(q.get("points", 1.0)),
                options=opts_by_q.get(q["id"], []),
            )
            for q in q_rows
        ]

    def create_assessment(self, creator_id: UUID | str, payload: AssessmentCreateRequest) -> AssessmentResponse:
        data = payload.model_dump(exclude_none=True)
        for uuid_field in ("education_level_id", "board_id", "stream_id", "subject_id", "chapter_id", "topic_id"):
            if uuid_field in data:
                data[uuid_field] = str(data[uuid_field])
        data["quiz_level"] = payload.quiz_level.value
        data["quiz_mode"] = payload.quiz_mode.value
        data["publication_status"] = payload.publication_status.value
        data["created_by"] = str(creator_id)
        saved = self.admin_assessments.insert_one(data)
        return AssessmentResponse(**saved)

    def add_question(self, assessment_id: UUID, payload: QuestionCreate) -> QuestionAdminResponse:
        self.admin_assessments.get_or_404(assessment_id, label="Assessment")
        if payload.question_type in (QuestionType.MCQ, QuestionType.TRUE_FALSE):
            if len(payload.options) < 2:
                raise ValidationError("MCQ and True/False questions require at least 2 answer options.")
            if not any(opt.is_correct for opt in payload.options):
                raise ValidationError("At least one answer option must be marked correct.")
        elif payload.question_type == QuestionType.FILL_BLANK and not payload.correct_answer_text:
            raise ValidationError("Fill-in-the-blank questions require correct_answer_text.")

        q_saved = self.questions.insert_one(
            {
                "assessment_id": str(assessment_id),
                "topic_id": str(payload.topic_id) if payload.topic_id else None,
                "question_order": payload.question_order,
                "question_type": payload.question_type.value,
                "prompt": payload.prompt,
                "explanation": payload.explanation,
                "correct_answer_text": payload.correct_answer_text,
                "points": payload.points,
            }
        )
        saved_options = []
        for opt in payload.options:
            o_saved = self.options.insert_one(
                {
                    "question_id": q_saved["id"],
                    "option_order": opt.option_order,
                    "option_text": opt.option_text,
                    "is_correct": opt.is_correct,
                }
            )
            saved_options.append(o_saved)

        return QuestionAdminResponse(**q_saved, options=saved_options)

    def start_attempt(self, student_id: UUID | str, assessment_id: UUID) -> AssessmentAttemptStartResponse:
        assessment = self.get_assessment(assessment_id, viewer_role=UserRole.STUDENT)
        existing_attempts = self.results.list_student_results(student_id, assessment_id=assessment_id)
        if assessment.max_attempts and len(existing_attempts) >= assessment.max_attempts:
            raise ConflictError("Maximum permitted attempts reached for this assessment.")

        next_attempt = len(existing_attempts) + 1
        questions = self.get_questions_for_student(assessment_id)
        max_score = sum(q.points for q in questions)

        result_row = self.results.insert_one(
            {
                "assessment_id": str(assessment_id),
                "student_id": str(student_id),
                "attempt_number": next_attempt,
                "status": "in_progress",
                "total_questions": len(questions),
                "correct_count": 0,
                "score_obtained": 0,
                "max_score": max_score,
                "score_percent": 0,
                "passed": False,
            }
        )
        self.activities.insert_one(
            {
                "user_id": str(student_id),
                "activity_type": "assessment_started",
                "entity_type": "assessment",
                "entity_id": str(assessment_id),
                "metadata": {"attempt_number": next_attempt, "quiz_mode": assessment.quiz_mode.value},
            }
        )
        return AssessmentAttemptStartResponse(
            result_id=result_row["id"],
            assessment=assessment,
            attempt_number=next_attempt,
            questions=questions,
        )

    def submit_assessment(
        self,
        student_id: UUID | str,
        assessment_id: UUID,
        payload: AssessmentSubmitRequest,
    ) -> AssessmentResultResponse:
        assessment = self.get_assessment(assessment_id, viewer_role=UserRole.STUDENT)
        q_rows = self.questions.list_for_assessment(assessment_id)
        if not q_rows:
            raise ValidationError("Assessment has no questions configured.")

        q_map = {str(q["id"]): q for q in q_rows}
        opt_rows = self.options.list_for_question_ids(list(q_map.keys()))
        opts_by_id = {str(opt["id"]): opt for opt in opt_rows}

        # Resolve or create attempt record
        if payload.result_id:
            result_row = self.results.get_or_404(payload.result_id, label="Assessment attempt")
            if str(result_row["student_id"]) != str(student_id) or str(result_row["assessment_id"]) != str(assessment_id):
                raise AuthorizationError("Cannot submit answers to an attempt belonging to another user or assessment.")
            if result_row.get("status") != "in_progress":
                raise ConflictError("This assessment attempt has already been submitted.")
        else:
            existing_attempts = self.results.list_student_results(student_id, assessment_id=assessment_id)
            if assessment.max_attempts and len(existing_attempts) >= assessment.max_attempts:
                raise ConflictError("Maximum permitted attempts reached for this assessment.")
            result_row = self.results.insert_one(
                {
                    "assessment_id": str(assessment_id),
                    "student_id": str(student_id),
                    "attempt_number": len(existing_attempts) + 1,
                    "status": "in_progress",
                    "total_questions": len(q_rows),
                }
            )

        submission_by_q: Dict[str, Any] = {}
        for ans in payload.answers:
            qid = str(ans.question_id)
            if qid not in q_map:
                raise ValidationError(f"Question {qid} does not belong to this assessment.")
            if qid in submission_by_q:
                raise ValidationError(f"Duplicate answer submitted for question {qid}.")
            submission_by_q[qid] = ans

        total_score = 0.0
        max_score = sum(float(q.get("points", 1.0)) for q in q_rows)
        correct_count = 0
        answer_records: List[Dict[str, Any]] = []
        feedback_list: List[QuestionGradedFeedback] = []
        topic_stats: Dict[str, Dict[str, int]] = {}

        now_iso = datetime.now(timezone.utc).isoformat()

        for q in q_rows:
            qid = str(q["id"])
            q_type = QuestionType(q["question_type"])
            points = float(q.get("points", 1.0))
            sub = submission_by_q.get(qid)
            is_correct = False
            selected_option_id: Optional[str] = None
            answer_text: Optional[str] = None

            if sub is not None:
                selected_option_id = str(sub.selected_option_id) if sub.selected_option_id else None
                answer_text = sub.answer_text

                if q_type in (QuestionType.MCQ, QuestionType.TRUE_FALSE):
                    if selected_option_id:
                        opt = opts_by_id.get(selected_option_id)
                        if not opt or str(opt["question_id"]) != qid:
                            raise ValidationError("Selected answer option does not belong to this question.")
                        is_correct = bool(opt.get("is_correct"))
                elif q_type == QuestionType.FILL_BLANK:
                    expected = (q.get("correct_answer_text") or "").strip().lower()
                    actual = (answer_text or "").strip().lower()
                    is_correct = bool(expected and actual == expected)
                elif q_type == QuestionType.SHORT_ANSWER:
                    expected = (q.get("correct_answer_text") or "").strip().lower()
                    actual = (answer_text or "").strip().lower()
                    is_correct = bool(expected and expected in actual)

            awarded = points if is_correct else 0.0
            if is_correct:
                correct_count += 1
            total_score += awarded

            answer_records.append(
                {
                    "result_id": result_row["id"],
                    "assessment_id": str(assessment_id),
                    "question_id": qid,
                    "student_id": str(student_id),
                    "selected_option_id": selected_option_id,
                    "answer_text": answer_text,
                    "is_correct": is_correct,
                    "points_awarded": awarded,
                    "answered_at": now_iso,
                }
            )
            if assessment.show_answers_after_submit:
                feedback_list.append(
                    QuestionGradedFeedback(
                        question_id=UUID(qid),
                        is_correct=is_correct,
                        points_awarded=awarded,
                        explanation=q.get("explanation"),
                    )
                )

            topic_id = q.get("topic_id") or (str(assessment.topic_id) if assessment.topic_id else None)
            if topic_id:
                bucket = topic_stats.setdefault(str(topic_id), {"answered": 0, "correct": 0})
                bucket["answered"] += 1
                if is_correct:
                    bucket["correct"] += 1

        self.answers.bulk_upsert(answer_records)

        score_percent = round((total_score / max_score) * 100.0, 2) if max_score > 0 else 0.0
        passed = score_percent >= float(assessment.passing_score_percent)

        updated_result = self.results.update_by_id(
            result_row["id"],
            {
                "status": "completed",
                "total_questions": len(q_rows),
                "correct_count": correct_count,
                "score_obtained": round(total_score, 2),
                "max_score": round(max_score, 2),
                "score_percent": score_percent,
                "passed": passed,
                "time_taken_seconds": payload.time_taken_seconds,
                "completed_at": now_iso,
            },
        )

        # Update topic mastery & weak topics
        existing_mastery = {
            str(m["topic_id"]): m for m in self.mastery.list_for_student(student_id)
        }
        for tid, stats in topic_stats.items():
            prev = existing_mastery.get(tid, {})
            attempts = int(prev.get("attempts_count", 0)) + 1
            prev_correct = int(prev.get("correct_answers_count", 0)) + stats["correct"]
            prev_total = int(prev.get("total_questions_answered", 0)) + stats["answered"]
            mastery_score = round((prev_correct / prev_total) * 100.0, 2) if prev_total > 0 else 0.0
            is_weak = mastery_score < 60.0
            self.mastery.upsert_mastery(
                {
                    "student_id": str(student_id),
                    "subject_id": str(assessment.subject_id) if assessment.subject_id else None,
                    "topic_id": tid,
                    "attempts_count": attempts,
                    "correct_answers_count": prev_correct,
                    "total_questions_answered": prev_total,
                    "mastery_score": mastery_score,
                    "is_weak_topic": is_weak,
                    "last_assessed_at": now_iso,
                }
            )
            if is_weak:
                self.recommendations.insert_one(
                    {
                        "student_id": str(student_id),
                        "subject_id": str(assessment.subject_id) if assessment.subject_id else None,
                        "topic_id": tid,
                        "title": "Review Weak Topic",
                        "reason": f"Scored {mastery_score}% accuracy on recent assessment '{assessment.title}'.",
                        "priority": 1,
                    }
                )

        self.activities.insert_one(
            {
                "user_id": str(student_id),
                "activity_type": "assessment_completed",
                "entity_type": "assessment",
                "entity_id": str(assessment_id),
                "metadata": {"score_percent": score_percent, "passed": passed},
            }
        )

        return AssessmentResultResponse(
            **updated_result,
            feedback=feedback_list if assessment.show_answers_after_submit else None,
        )

    def list_my_results(
        self,
        student_id: UUID | str,
        *,
        assessment_id: Optional[UUID] = None,
    ) -> List[AssessmentResultResponse]:
        rows = self.results.list_student_results(student_id, assessment_id=assessment_id)
        return [AssessmentResultResponse(**row) for row in rows]

    def get_my_result(
        self,
        student_id: UUID | str,
        result_id: UUID,
    ) -> AssessmentResultResponse:
        row = self.results.get_or_404(result_id, label="Assessment result")
        if str(row.get("student_id")) != str(student_id):
            raise AuthorizationError("Cannot view another student's assessment result.")

        feedback: Optional[List[QuestionGradedFeedback]] = None
        assessment_row = self.assessments.get_by_id(row["assessment_id"])
        if assessment_row and assessment_row.get("show_answers_after_submit") and row.get("status") == "completed":
            q_rows = {str(q["id"]): q for q in self.questions.list_for_assessment(row["assessment_id"])}
            ans_rows = self.answers.list_for_result(result_id)
            feedback = [
                QuestionGradedFeedback(
                    question_id=UUID(str(a["question_id"])),
                    is_correct=bool(a.get("is_correct")),
                    points_awarded=float(a.get("points_awarded", 0.0)),
                    explanation=(q_rows.get(str(a["question_id"])) or {}).get("explanation"),
                )
                for a in ans_rows
            ]

        return AssessmentResultResponse(**row, feedback=feedback)
