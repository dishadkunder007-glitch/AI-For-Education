"""Repositories for assessments, questions, options, results, and student answers."""

from typing import Any, Dict, List, Optional, Tuple
from uuid import UUID

from app.repositories.base import BaseRepository


class AssessmentRepository(BaseRepository):
    table_name = "assessments"

    def list_filtered(
        self,
        *,
        education_level_id: Optional[UUID] = None,
        education_level_ids: Optional[List[str]] = None,
        board_id: Optional[UUID] = None,
        stream_id: Optional[UUID] = None,
        subject_id: Optional[UUID] = None,
        chapter_id: Optional[UUID] = None,
        topic_id: Optional[UUID] = None,
        quiz_level: Optional[str] = None,
        quiz_mode: Optional[str] = None,
        is_mock_exam: Optional[bool] = None,
        publication_status: Optional[str] = "published",
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[Dict[str, Any]], Optional[int]]:
        if education_level_ids is not None and not education_level_id and not education_level_ids:
            return [], 0

        query = self.client.table(self.table_name).select("*", count="exact")
        if education_level_id:
            query = query.eq("education_level_id", str(education_level_id))
        elif education_level_ids:
            query = query.in_("education_level_id", education_level_ids)

        for key, value in (
            ("board_id", board_id),
            ("stream_id", stream_id),
            ("subject_id", subject_id),
            ("chapter_id", chapter_id),
            ("topic_id", topic_id),
            ("quiz_level", quiz_level),
            ("quiz_mode", quiz_mode),
            ("is_mock_exam", is_mock_exam),
            ("publication_status", publication_status),
        ):
            if value is not None:
                query = query.eq(key, str(value) if isinstance(value, UUID) else value)

        offset = (page - 1) * page_size
        query = query.order("created_at", desc=True).range(offset, offset + page_size - 1)
        resp = self._execute(query, f"listing {self.table_name}")
        return list(resp.data or []), getattr(resp, "count", None)


class QuestionRepository(BaseRepository):
    table_name = "questions"

    def list_for_assessment(self, assessment_id: UUID | str) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(
            filters={"assessment_id": str(assessment_id)},
            order_by="question_order",
            page_size=100,
        )
        return rows


class AnswerOptionRepository(BaseRepository):
    table_name = "answer_options"

    def list_for_question_ids(self, question_ids: List[str]) -> List[Dict[str, Any]]:
        if not question_ids:
            return []
        query = (
            self.client.table(self.table_name)
            .select("*")
            .in_("question_id", question_ids)
            .order("option_order")
        )
        resp = self._execute(query, "listing answer options")
        return list(resp.data or [])


class AssessmentResultRepository(BaseRepository):
    table_name = "assessment_results"

    def list_student_results(
        self,
        student_id: UUID | str,
        *,
        assessment_id: Optional[UUID] = None,
    ) -> List[Dict[str, Any]]:
        filters: Dict[str, Any] = {"student_id": str(student_id)}
        if assessment_id:
            filters["assessment_id"] = str(assessment_id)
        rows, _ = self.list_rows(
            filters=filters,
            order_by="created_at",
            desc=True,
            page_size=100,
        )
        return rows


class StudentAnswerRepository(BaseRepository):
    table_name = "student_answers"

    def list_for_result(self, result_id: UUID | str) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(
            filters={"result_id": str(result_id)},
            order_by="answered_at",
            page_size=200,
        )
        return rows

    def bulk_upsert(self, rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        if not rows:
            return []
        query = self.client.table(self.table_name).upsert(
            rows,
            on_conflict="result_id,question_id",
        )
        resp = self._execute(query, "saving student answers")
        return list(resp.data or [])
