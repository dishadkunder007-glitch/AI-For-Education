-- Enable pgvector extension for real PostgreSQL vector similarity search
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Student Management
CREATE TABLE IF NOT EXISTS "students" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'student',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "students_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "students_email_key" ON "students"("email");
CREATE INDEX IF NOT EXISTS "students_email_idx" ON "students"("email");

CREATE TABLE IF NOT EXISTS "student_profiles" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "ageOrDob" TEXT,
    "isUnder18" BOOLEAN NOT NULL DEFAULT true,
    "xp" INTEGER NOT NULL DEFAULT 100,
    "stars" INTEGER NOT NULL DEFAULT 5,
    "streakDays" INTEGER NOT NULL DEFAULT 1,
    "dailyStars" INTEGER NOT NULL DEFAULT 0,
    "weeklyStars" INTEGER NOT NULL DEFAULT 0,
    "lastRewardOn" TEXT,
    "avatarColor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "student_profiles_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "student_profiles_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "student_profiles_studentId_key" ON "student_profiles"("studentId");

CREATE TABLE IF NOT EXISTS "student_preferences" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "educationStage" TEXT NOT NULL,
    "classLevel" TEXT NOT NULL,
    "board" TEXT NOT NULL DEFAULT 'CBSE',
    "stream" TEXT,
    "scienceCombo" TEXT,
    "preferredLanguage" TEXT NOT NULL DEFAULT 'English',
    "onboarded" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "student_preferences_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "student_preferences_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "student_preferences_studentId_key" ON "student_preferences"("studentId");
CREATE INDEX IF NOT EXISTS "student_preferences_educationStage_classLevel_idx" ON "student_preferences"("educationStage", "classLevel");

CREATE TABLE IF NOT EXISTS "guardian_consents" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "guardianAssisted" BOOLEAN NOT NULL DEFAULT true,
    "guardianName" TEXT,
    "guardianRelation" TEXT,
    "guardianContact" TEXT,
    "consentAccepted" BOOLEAN NOT NULL DEFAULT false,
    "consentedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "guardian_consents_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "guardian_consents_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "guardian_consents_studentId_key" ON "guardian_consents"("studentId");

-- 2. Academic Structure
CREATE TABLE IF NOT EXISTS "education_stages" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "education_stages_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "education_stages_code_key" ON "education_stages"("code");

CREATE TABLE IF NOT EXISTS "classes" (
    "id" TEXT NOT NULL,
    "stageId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "classes_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "classes_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "education_stages"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "classes_name_key" ON "classes"("name");
CREATE INDEX IF NOT EXISTS "classes_stageId_idx" ON "classes"("stageId");

CREATE TABLE IF NOT EXISTS "boards" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "boards_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "boards_code_key" ON "boards"("code");
CREATE UNIQUE INDEX IF NOT EXISTS "boards_name_key" ON "boards"("name");

CREATE TABLE IF NOT EXISTS "streams" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "streams_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "streams_code_key" ON "streams"("code");

CREATE TABLE IF NOT EXISTS "subjects" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "stageId" TEXT NOT NULL,
    "streamId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "color" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "subjects_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "subjects_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "education_stages"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "subjects_streamId_fkey" FOREIGN KEY ("streamId") REFERENCES "streams"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "subjects_slug_key" ON "subjects"("slug");
CREATE INDEX IF NOT EXISTS "subjects_stageId_streamId_idx" ON "subjects"("stageId", "streamId");

CREATE TABLE IF NOT EXISTS "chapters" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "subBranch" TEXT,
    "summary" TEXT NOT NULL,
    "duration" TEXT,
    "textbookRef" TEXT,
    "objectives" JSONB,
    "keyConcepts" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "chapters_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chapters_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "chapters_slug_key" ON "chapters"("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "chapters_subjectId_number_key" ON "chapters"("subjectId", "number");
CREATE INDEX IF NOT EXISTS "chapters_subjectId_idx" ON "chapters"("subjectId");

CREATE TABLE IF NOT EXISTS "topics" (
    "id" TEXT NOT NULL,
    "chapterId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "topics_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "topics_chapterId_fkey" FOREIGN KEY ("chapterId") REFERENCES "chapters"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "topics_chapterId_name_key" ON "topics"("chapterId", "name");
CREATE INDEX IF NOT EXISTS "topics_chapterId_idx" ON "topics"("chapterId");

-- 3. Educational Content
CREATE TABLE IF NOT EXISTS "questions" (
    "id" TEXT NOT NULL,
    "externalCode" TEXT NOT NULL,
    "bankMode" TEXT NOT NULL,
    "stageCode" TEXT NOT NULL,
    "classId" TEXT,
    "classLabel" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "subjectName" TEXT NOT NULL,
    "chapterId" TEXT,
    "topicId" TEXT,
    "topicName" TEXT,
    "difficulty" TEXT NOT NULL DEFAULT 'Medium',
    "prompt" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "questions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "questions_classId_fkey" FOREIGN KEY ("classId") REFERENCES "classes"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "questions_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "questions_chapterId_fkey" FOREIGN KEY ("chapterId") REFERENCES "chapters"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "questions_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "topics"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "questions_externalCode_key" ON "questions"("externalCode");
CREATE INDEX IF NOT EXISTS "questions_bankMode_classLabel_subjectName_idx" ON "questions"("bankMode", "classLabel", "subjectName");

CREATE TABLE IF NOT EXISTS "answer_options" (
    "id" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "optionIndex" INTEGER NOT NULL,
    "optionText" TEXT NOT NULL,
    "isCorrect" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "answer_options_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "answer_options_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "answer_options_questionId_optionIndex_key" ON "answer_options"("questionId", "optionIndex");

CREATE TABLE IF NOT EXISTS "question_explanations" (
    "id" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    CONSTRAINT "question_explanations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "question_explanations_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "question_explanations_questionId_key" ON "question_explanations"("questionId");

CREATE TABLE IF NOT EXISTS "practice_sets" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "classLabel" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "practice_sets_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "practice_sets_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "practice_sets_code_key" ON "practice_sets"("code");
CREATE INDEX IF NOT EXISTS "practice_sets_classLabel_subjectId_idx" ON "practice_sets"("classLabel", "subjectId");

CREATE TABLE IF NOT EXISTS "quizzes" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "classLabel" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "chapterSlug" TEXT,
    "passPct" INTEGER NOT NULL DEFAULT 50,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "quizzes_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "quizzes_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "quizzes_code_key" ON "quizzes"("code");
CREATE INDEX IF NOT EXISTS "quizzes_classLabel_subjectId_idx" ON "quizzes"("classLabel", "subjectId");

CREATE TABLE IF NOT EXISTS "mock_tests" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "classLabel" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "durationSec" INTEGER NOT NULL DEFAULT 600,
    "totalMarks" INTEGER NOT NULL DEFAULT 10,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "mock_tests_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "mock_tests_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "mock_tests_code_key" ON "mock_tests"("code");
CREATE INDEX IF NOT EXISTS "mock_tests_classLabel_subjectId_idx" ON "mock_tests"("classLabel", "subjectId");

CREATE TABLE IF NOT EXISTS "omr_tests" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "stream" TEXT NOT NULL,
    "scienceCombo" TEXT,
    "subjectId" TEXT,
    "durationSec" INTEGER NOT NULL DEFAULT 1800,
    "marksRight" INTEGER NOT NULL DEFAULT 4,
    "marksWrong" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "omr_tests_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "omr_tests_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "omr_tests_code_key" ON "omr_tests"("code");
CREATE INDEX IF NOT EXISTS "omr_tests_stream_scienceCombo_idx" ON "omr_tests"("stream", "scienceCombo");

CREATE TABLE IF NOT EXISTS "omr_questions" (
    "id" TEXT NOT NULL,
    "omrTestId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    CONSTRAINT "omr_questions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "omr_questions_omrTestId_fkey" FOREIGN KEY ("omrTestId") REFERENCES "omr_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "omr_questions_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "omr_questions_omrTestId_questionId_key" ON "omr_questions"("omrTestId", "questionId");
CREATE UNIQUE INDEX IF NOT EXISTS "omr_questions_omrTestId_orderIndex_key" ON "omr_questions"("omrTestId", "orderIndex");

CREATE TABLE IF NOT EXISTS "learning_activities" (
    "id" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subtitle" TEXT,
    "classId" TEXT,
    "classGroups" JSONB NOT NULL,
    "starsReward" INTEGER NOT NULL DEFAULT 3,
    "duration" TEXT,
    "slidesJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "learning_activities_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "learning_activities_classId_fkey" FOREIGN KEY ("classId") REFERENCES "classes"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "learning_activities_externalId_key" ON "learning_activities"("externalId");
CREATE INDEX IF NOT EXISTS "learning_activities_category_idx" ON "learning_activities"("category");

CREATE TABLE IF NOT EXISTS "nursery_rhymes" (
    "id" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "classGroups" JSONB NOT NULL,
    "lyricsJson" JSONB NOT NULL,
    "starsReward" INTEGER NOT NULL DEFAULT 3,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "nursery_rhymes_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "nursery_rhymes_externalId_key" ON "nursery_rhymes"("externalId");

CREATE TABLE IF NOT EXISTS "learning_resources" (
    "id" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subjectId" TEXT,
    "subjectName" TEXT NOT NULL,
    "chapterTitle" TEXT NOT NULL,
    "topicName" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "stageLevel" TEXT NOT NULL,
    "durationOrSize" TEXT,
    "summary" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "learning_resources_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "learning_resources_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "learning_resources_externalId_key" ON "learning_resources"("externalId");
CREATE INDEX IF NOT EXISTS "learning_resources_stageLevel_subjectName_idx" ON "learning_resources"("stageLevel", "subjectName");

-- 4. Progress & Assessment
CREATE TABLE IF NOT EXISTS "student_progress" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "completedEarlyIds" JSONB NOT NULL DEFAULT '[]',
    "completedChapterIds" JSONB NOT NULL DEFAULT '[]',
    "passedQuizChapterIds" JSONB NOT NULL DEFAULT '[]',
    "passedRoadmapKeys" JSONB NOT NULL DEFAULT '[]',
    "earnedBadgeIds" JSONB NOT NULL DEFAULT '[]',
    "bookmarkedResourceIds" JSONB NOT NULL DEFAULT '[]',
    "quizScores" JSONB NOT NULL DEFAULT '{}',
    "weeklyProgress" JSONB NOT NULL DEFAULT '[]',
    "autoGameInviteCount" INTEGER NOT NULL DEFAULT 0,
    "totalStudySeconds" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "student_progress_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "student_progress_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "student_progress_studentId_key" ON "student_progress"("studentId");

CREATE TABLE IF NOT EXISTS "activity_attempts" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "attemptNumber" INTEGER NOT NULL DEFAULT 1,
    "completed" BOOLEAN NOT NULL DEFAULT true,
    "starsAwarded" INTEGER NOT NULL DEFAULT 0,
    "pointsAwarded" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "activity_attempts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "activity_attempts_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "activity_attempts_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "learning_activities"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "activity_attempts_studentId_activityId_key" ON "activity_attempts"("studentId", "activityId");

CREATE TABLE IF NOT EXISTS "quiz_attempts" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "quizId" TEXT,
    "chapterSlug" TEXT,
    "subjectName" TEXT NOT NULL,
    "scorePct" INTEGER NOT NULL,
    "correctCount" INTEGER NOT NULL,
    "totalCount" INTEGER NOT NULL,
    "answersJson" JSONB NOT NULL,
    "pointsAwarded" INTEGER NOT NULL DEFAULT 0,
    "starsAwarded" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "quiz_attempts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "quiz_attempts_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "quiz_attempts_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "quizzes"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "quiz_attempts_studentId_createdAt_idx" ON "quiz_attempts"("studentId", "createdAt");

CREATE TABLE IF NOT EXISTS "mock_test_attempts" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "mockTestId" TEXT,
    "classLabel" TEXT NOT NULL,
    "subjectName" TEXT NOT NULL,
    "correctCount" INTEGER NOT NULL,
    "totalCount" INTEGER NOT NULL,
    "scorePct" INTEGER NOT NULL,
    "answersJson" JSONB NOT NULL,
    "durationSec" INTEGER NOT NULL DEFAULT 0,
    "pointsAwarded" INTEGER NOT NULL DEFAULT 0,
    "starsAwarded" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "mock_test_attempts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "mock_test_attempts_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "mock_test_attempts_mockTestId_fkey" FOREIGN KEY ("mockTestId") REFERENCES "mock_tests"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "mock_test_attempts_studentId_createdAt_idx" ON "mock_test_attempts"("studentId", "createdAt");

CREATE TABLE IF NOT EXISTS "omr_submissions" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "omrTestId" TEXT,
    "stream" TEXT NOT NULL,
    "scienceCombo" TEXT,
    "correctCount" INTEGER NOT NULL,
    "wrongCount" INTEGER NOT NULL,
    "unanswered" INTEGER NOT NULL,
    "netScore" INTEGER NOT NULL,
    "maxScore" INTEGER NOT NULL,
    "answersJson" JSONB NOT NULL,
    "pointsAwarded" INTEGER NOT NULL DEFAULT 0,
    "starsAwarded" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "omr_submissions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "omr_submissions_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "omr_submissions_omrTestId_fkey" FOREIGN KEY ("omrTestId") REFERENCES "omr_tests"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "omr_submissions_studentId_createdAt_idx" ON "omr_submissions"("studentId", "createdAt");

CREATE TABLE IF NOT EXISTS "subject_progress" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "completedChapters" INTEGER NOT NULL DEFAULT 0,
    "totalStudySeconds" INTEGER NOT NULL DEFAULT 0,
    "masteryPct" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "subject_progress_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "subject_progress_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "subject_progress_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "subject_progress_studentId_subjectId_key" ON "subject_progress"("studentId", "subjectId");

CREATE TABLE IF NOT EXISTS "chapter_progress" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "chapterId" TEXT NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "quizPassed" BOOLEAN NOT NULL DEFAULT false,
    "bestScore" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "chapter_progress_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chapter_progress_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "chapter_progress_chapterId_fkey" FOREIGN KEY ("chapterId") REFERENCES "chapters"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "chapter_progress_studentId_chapterId_key" ON "chapter_progress"("studentId", "chapterId");

CREATE TABLE IF NOT EXISTS "study_sessions" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "subjectId" TEXT,
    "subjectName" TEXT NOT NULL,
    "activeSeconds" INTEGER NOT NULL,
    "sessionDate" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "study_sessions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "study_sessions_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "study_sessions_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "study_sessions_studentId_sessionDate_idx" ON "study_sessions"("studentId", "sessionDate");

CREATE TABLE IF NOT EXISTS "student_reward_claims" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "rewardKey" TEXT NOT NULL,
    "attemptNumber" INTEGER NOT NULL DEFAULT 1,
    "points" INTEGER NOT NULL DEFAULT 10,
    "stars" INTEGER NOT NULL DEFAULT 3,
    "label" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "student_reward_claims_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "student_reward_claims_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "student_reward_claims_studentId_rewardKey_key" ON "student_reward_claims"("studentId", "rewardKey");
CREATE INDEX IF NOT EXISTS "student_reward_claims_studentId_createdAt_idx" ON "student_reward_claims"("studentId", "createdAt");

CREATE TABLE IF NOT EXISTS "student_tasks" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "due" TEXT NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "student_tasks_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "student_tasks_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "student_tasks_studentId_idx" ON "student_tasks"("studentId");

CREATE TABLE IF NOT EXISTS "student_calendar_events" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "student_calendar_events_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "student_calendar_events_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "student_calendar_events_studentId_date_idx" ON "student_calendar_events"("studentId", "date");

-- 5. AI System & RAG (pgvector)
CREATE TABLE IF NOT EXISTS "ai_conversations" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "educationStage" TEXT NOT NULL,
    "classLevel" TEXT NOT NULL,
    "board" TEXT,
    "stream" TEXT,
    "subject" TEXT,
    "chapter" TEXT,
    "language" TEXT NOT NULL DEFAULT 'English',
    "retentionUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ai_conversations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ai_conversations_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "ai_conversations_studentId_updatedAt_idx" ON "ai_conversations"("studentId", "updatedAt");

CREATE TABLE IF NOT EXISTS "ai_messages" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "citationsJson" JSONB,
    "toolCallsJson" JSONB,
    "attachmentName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ai_messages_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ai_messages_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "ai_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "ai_messages_conversationId_createdAt_idx" ON "ai_messages"("conversationId", "createdAt");

CREATE TABLE IF NOT EXISTS "ai_usage_logs" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "conversationId" TEXT,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "actionType" TEXT NOT NULL,
    "promptTokens" INTEGER NOT NULL DEFAULT 0,
    "completionTokens" INTEGER NOT NULL DEFAULT 0,
    "totalTokens" INTEGER NOT NULL DEFAULT 0,
    "latencyMs" INTEGER NOT NULL DEFAULT 0,
    "success" BOOLEAN NOT NULL DEFAULT true,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ai_usage_logs_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ai_usage_logs_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ai_usage_logs_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "ai_conversations"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "ai_usage_logs_studentId_createdAt_idx" ON "ai_usage_logs"("studentId", "createdAt");

CREATE TABLE IF NOT EXISTS "curriculum_documents" (
    "id" TEXT NOT NULL,
    "sourceKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "educationStage" TEXT NOT NULL,
    "classLevel" TEXT,
    "board" TEXT,
    "stream" TEXT,
    "subject" TEXT NOT NULL,
    "chapter" TEXT,
    "topic" TEXT,
    "language" TEXT NOT NULL DEFAULT 'English',
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "curriculum_documents_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "curriculum_documents_sourceKey_key" ON "curriculum_documents"("sourceKey");
CREATE INDEX IF NOT EXISTS "curriculum_documents_educationStage_classLevel_stream_subject_idx" ON "curriculum_documents"("educationStage", "classLevel", "stream", "subject");

CREATE TABLE IF NOT EXISTS "document_chunks" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "tokenCount" INTEGER NOT NULL DEFAULT 0,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "document_chunks_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "document_chunks_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "curriculum_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "document_chunks_documentId_chunkIndex_key" ON "document_chunks"("documentId", "chunkIndex");
CREATE INDEX IF NOT EXISTS "document_chunks_documentId_idx" ON "document_chunks"("documentId");

CREATE TABLE IF NOT EXISTS "document_embeddings" (
    "id" TEXT NOT NULL,
    "chunkId" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "dimensions" INTEGER NOT NULL DEFAULT 384,
    "embedding" vector(384),
    "embeddingArray" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "document_embeddings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "document_embeddings_chunkId_fkey" FOREIGN KEY ("chunkId") REFERENCES "document_chunks"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "document_embeddings_chunkId_key" ON "document_embeddings"("chunkId");
