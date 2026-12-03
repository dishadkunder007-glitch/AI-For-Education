"""Canonical domain enumerations used across schemas, services, and database contracts."""

from enum import Enum


class UserRole(str, Enum):
    STUDENT = "student"
    PARENT = "parent"
    ADMIN = "admin"


class PublicRegistrationRole(str, Enum):
    """Roles permitted during public self-registration (Admin is strictly excluded)."""

    STUDENT = "student"
    PARENT = "parent"


class AccountStatus(str, Enum):
    ACTIVE = "active"
    SUSPENDED = "suspended"
    PENDING_VERIFICATION = "pending_verification"


class ExperienceGroup(str, Enum):
    NURSERY_TO_5 = "nursery_to_5"
    CLASSES_6_TO_10 = "classes_6_to_10"
    PUC = "puc"


class RelationshipStatus(str, Enum):
    PENDING = "pending"
    VERIFIED = "verified"
    REJECTED = "rejected"
    REVOKED = "revoked"


class ConsentStatus(str, Enum):
    PENDING = "pending"
    GRANTED = "granted"
    REVOKED = "revoked"


class PublicationStatus(str, Enum):
    DRAFT = "draft"
    PENDING_REVIEW = "pending_review"
    PUBLISHED = "published"
    ARCHIVED = "archived"


class ResourceType(str, Enum):
    TEXT_LESSON = "text_lesson"
    PDF_NOTE = "pdf_note"
    IMAGE = "image"
    VIDEO = "video"
    AUDIO = "audio"
    PRACTICE_QUESTIONS = "practice_questions"
    INTERACTIVE_ACTIVITY = "interactive_activity"
    QUIZ = "quiz"
    FLASHCARD = "flashcard"
    PHONICS = "phonics"
    RHYME = "rhyme"
    STORY = "story"
    GAME = "game"
    EXTERNAL_LINK = "external_link"


class QuizLevel(str, Enum):
    NURSERY = "nursery"
    PRIMARY = "primary"
    MIDDLE = "middle"
    HIGH_SCHOOL = "high_school"
    PUC = "puc"


class QuizMode(str, Enum):
    STANDARD = "standard"
    RAPID_FIRE = "rapid_fire"


class QuestionType(str, Enum):
    MCQ = "mcq"
    TRUE_FALSE = "true_false"
    FILL_BLANK = "fill_blank"
    SHORT_ANSWER = "short_answer"


class ProgressStatus(str, Enum):
    NOT_STARTED = "not_started"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
