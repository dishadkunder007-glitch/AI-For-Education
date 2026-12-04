-- Additive Migration 0002: Teach-Back Mode & Mistake Autopsy

CREATE TABLE IF NOT EXISTS "teach_back_sessions" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "board" TEXT NOT NULL,
    "class" TEXT NOT NULL,
    "stream" TEXT,
    "subject" TEXT NOT NULL,
    "chapter" TEXT NOT NULL,
    "concept" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'EN',
    "mascot" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "turnCount" INTEGER NOT NULL DEFAULT 0,
    "score" INTEGER,
    "coveredPoints" JSONB NOT NULL DEFAULT '[]',
    "missedPoints" JSONB NOT NULL DEFAULT '[]',
    "incorrectPoints" JSONB NOT NULL DEFAULT '[]',
    "feedbackSummary" TEXT,
    "xpAwarded" INTEGER NOT NULL DEFAULT 0,
    "retentionUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    CONSTRAINT "teach_back_sessions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "teach_back_sessions_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "teach_back_sessions_studentId_idx" ON "teach_back_sessions"("studentId");
CREATE INDEX IF NOT EXISTS "teach_back_sessions_createdAt_idx" ON "teach_back_sessions"("createdAt");
CREATE INDEX IF NOT EXISTS "teach_back_sessions_chapter_subject_idx" ON "teach_back_sessions"("chapter", "subject");

CREATE TABLE IF NOT EXISTS "teach_back_turns" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "inputMode" TEXT NOT NULL DEFAULT 'TEXT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "teach_back_turns_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "teach_back_turns_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "teach_back_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "teach_back_turns_sessionId_createdAt_idx" ON "teach_back_turns"("sessionId", "createdAt");

CREATE TABLE IF NOT EXISTS "mistake_analyses" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "quizAttemptId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "chapter" TEXT NOT NULL,
    "topic" TEXT,
    "category" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    "explanation" TEXT NOT NULL,
    "suggestedFix" TEXT NOT NULL,
    "timeSpentSeconds" INTEGER,
    "answerChangeCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "mistake_analyses_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "mistake_analyses_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "mistake_analyses_quizAttemptId_fkey" FOREIGN KEY ("quizAttemptId") REFERENCES "quiz_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "mistake_analyses_studentId_quizAttemptId_questionId_key" ON "mistake_analyses"("studentId", "quizAttemptId", "questionId");
CREATE INDEX IF NOT EXISTS "mistake_analyses_studentId_idx" ON "mistake_analyses"("studentId");
CREATE INDEX IF NOT EXISTS "mistake_analyses_category_idx" ON "mistake_analyses"("category");
CREATE INDEX IF NOT EXISTS "mistake_analyses_createdAt_idx" ON "mistake_analyses"("createdAt");

CREATE TABLE IF NOT EXISTS "mistake_fingerprints" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "subject" TEXT NOT NULL DEFAULT 'ALL',
    "countsByCategory" JSONB NOT NULL DEFAULT '{}',
    "topWeakTopics" JSONB NOT NULL DEFAULT '[]',
    "lastComputedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "mistake_fingerprints_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "mistake_fingerprints_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "mistake_fingerprints_studentId_subject_key" ON "mistake_fingerprints"("studentId", "subject");
CREATE INDEX IF NOT EXISTS "mistake_fingerprints_studentId_idx" ON "mistake_fingerprints"("studentId");
