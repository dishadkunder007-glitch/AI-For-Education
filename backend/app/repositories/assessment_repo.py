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
        subject_id: Optional[UUID] = None,
        quiz_level: Optional[str] = None,
        quiz_mode: Optional[str] = None,
        is_mock_exam: Optional[bool] = None,
        publication_status: Optional[str] = "published",
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[Dict[str, Any]], Optional[int]]:
        filters: Dict[str, Any] = {}
        for key, value in (
            ("education_level_id", education_level_id),
            ("subject_id", subject_id),
            ("quiz_level", quiz_level),
            ("quiz_mode", quiz_mode),
            ("is_mock_exam", is_mock_exam),
            ("publication_status", publication_status),
        ):
            if value is not None:
                filters[key] = value
        return self.list_rows(
            filters=filters,
            order_by="created_at",
            desc=True,
            page=page,
            page_size=page_size,
            count_exact=True,
        )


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

    def bulk_upsert(self, rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        if not rows:
            return []
        query = self.client.table(self.table_name).upsert(
            rows,
            on_conflict="result_id,question_id",
        )
        resp = self._execute(query, "saving student answers")
        return list(resp.data or [])
