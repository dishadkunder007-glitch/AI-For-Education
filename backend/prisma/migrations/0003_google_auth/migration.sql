-- Additive migration for Google Identity Services authentication
ALTER TABLE "students" ALTER COLUMN "passwordHash" DROP NOT NULL;
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "googleId" TEXT;
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "authProvider" TEXT NOT NULL DEFAULT 'local';
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "avatarUrl" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "students_googleId_key" ON "students"("googleId");
