"""Assessment, quiz, question, submission, and grading schemas."""

from datetime import datetime
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.enums import PublicationStatus, QuestionType, QuizLevel, QuizMode


class AnswerOptionCreate(BaseModel):
    option_order: int = Field(default=1, gt=0)
    option_text: str = Field(min_length=1, max_length=500)
    is_correct: bool = False


class AnswerOptionPublicResponse(BaseModel):
    """Public option shape: intentionally omits is_correct."""

    id: UUID
    question_id: UUID
    option_order: int
    option_text: str


class AnswerOptionAdminResponse(AnswerOptionPublicResponse):
    is_correct: bool


class QuestionCreate(BaseModel):
    topic_id: Optional[UUID] = None
    question_order: int = Field(default=1, gt=0)
    question_type: QuestionType
    prompt: str = Field(min_length=2, max_length=2000)
    explanation: Optional[str] = Field(default=None, max_length=2000)
    correct_answer_text: Optional[str] = Field(default=None, max_length=500)
    points: float = Field(default=1.0, gt=0, le=100)
    options: List[AnswerOptionCreate] = Field(default_factory=list)


class QuestionPublicResponse(BaseModel):
    """Public question shape: strips correct_answer_text and option correctness."""

    id: UUID
    assessment_id: UUID
    topic_id: Optional[UUID] = None
    question_order: int
    question_type: QuestionType
    prompt: str
    points: float
    options: List[AnswerOptionPublicResponse] = Field(default_factory=list)


class QuestionAdminResponse(BaseModel):
    id: UUID
    assessment_id: UUID
    topic_id: Optional[UUID] = None
    question_order: int
    question_type: QuestionType
    prompt: str
    explanation: Optional[str] = None
    correct_answer_text: Optional[str] = None
    points: float
    options: List[AnswerOptionAdminResponse] = Field(default_factory=list)


class AssessmentCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    education_level_id: UUID
    board_id: Optional[UUID] = None
    stream_id: Optional[UUID] = None
    subject_id: Optional[UUID] = None
    chapter_id: Optional[UUID] = None
    topic_id: Optional[UUID] = None
    quiz_level: QuizLevel
    quiz_mode: QuizMode = QuizMode.STANDARD
    is_mock_exam: bool = False
    time_limit_seconds: Optional[int] = Field(default=None, gt=0)
    passing_score_percent: float = Field(default=40.0, ge=0, le=100)
    max_attempts: Optional[int] = Field(default=None, gt=0)
    show_answers_after_submit: bool = True
    publication_status: PublicationStatus = PublicationStatus.DRAFT


class AssessmentResponse(BaseModel):
    id: UUID
    title: str
    description: Optional[str] = None
    education_level_id: UUID
    board_id: Optional[UUID] = None
    stream_id: Optional[UUID] = None
    subject_id: Optional[UUID] = None
    chapter_id: Optional[UUID] = None
    topic_id: Optional[UUID] = None
    quiz_level: QuizLevel
    quiz_mode: QuizMode
    is_mock_exam: bool = False
    time_limit_seconds: Optional[int] = None
    passing_score_percent: float = 40.0
    max_attempts: Optional[int] = None
    show_answers_after_submit: bool = True
    publication_status: PublicationStatus = PublicationStatus.DRAFT
    created_at: Optional[datetime] = None


class AssessmentAttemptStartResponse(BaseModel):
    result_id: UUID
    assessment: AssessmentResponse
    attempt_number: int
    questions: List[QuestionPublicResponse]


class AnswerSubmissionItem(BaseModel):
    question_id: UUID
    selected_option_id: Optional[UUID] = None
    answer_text: Optional[str] = Field(default=None, max_length=2000)


class AssessmentSubmitRequest(BaseModel):
    result_id: Optional[UUID] = None
    time_taken_seconds: Optional[int] = Field(default=None, ge=0)
    answers: List[AnswerSubmissionItem] = Field(default_factory=list)


class QuestionGradedFeedback(BaseModel):
    question_id: UUID
    is_correct: bool
    points_awarded: float
    explanation: Optional[str] = None


class AssessmentResultResponse(BaseModel):
    id: UUID
    assessment_id: UUID
    student_id: UUID
    attempt_number: int
    status: str
    total_questions: int
    correct_count: int
    score_obtained: float
    max_score: float
    score_percent: float
    passed: bool
    time_taken_seconds: Optional[int] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    feedback: Optional[List[QuestionGradedFeedback]] = None
