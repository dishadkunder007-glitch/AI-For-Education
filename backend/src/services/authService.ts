import { OAuth2Client } from 'google-auth-library';
import { prisma } from '../database/prismaClient.js';
import { env } from '../config/env.js';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  ServiceUnavailableError,
  UnauthorizedError,
} from '../utils/errors.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signAccessToken } from '../utils/jwt.js';

const DEFAULT_WEEKLY_PROGRESS = [
  { day: 'Mon', studyMinutes: 0, chaptersCompleted: 0, progressScore: 0 },
  { day: 'Tue', studyMinutes: 0, chaptersCompleted: 0, progressScore: 0 },
  { day: 'Wed', studyMinutes: 0, chaptersCompleted: 0, progressScore: 0 },
  { day: 'Thu', studyMinutes: 0, chaptersCompleted: 0, progressScore: 0 },
  { day: 'Fri', studyMinutes: 0, chaptersCompleted: 0, progressScore: 0 },
  { day: 'Sat', studyMinutes: 0, chaptersCompleted: 0, progressScore: 0 },
  { day: 'Sun', studyMinutes: 0, chaptersCompleted: 0, progressScore: 0 },
];

export interface VerifiedGoogleIdentity {
  sub: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  picture?: string;
}

type GoogleIdTokenVerifierFn = (credential: string) => Promise<VerifiedGoogleIdentity>;
let googleIdTokenVerifierOverride: GoogleIdTokenVerifierFn | undefined;

/** Test hook allowing unit/integration tests to verify Google token paths without external calls. */
export function setGoogleIdTokenVerifierForTests(fn?: GoogleIdTokenVerifierFn): void {
  googleIdTokenVerifierOverride = fn;
}

async function verifyGoogleCredential(credential: string): Promise<VerifiedGoogleIdentity> {
  if (googleIdTokenVerifierOverride) {
    return googleIdTokenVerifierOverride(credential);
  }

  if (!env.googleClientId) {
    throw new ServiceUnavailableError(
      'Google Sign-In is not configured on the backend server. Set GOOGLE_CLIENT_ID in backend/.env.'
    );
  }

  try {
    const client = new OAuth2Client(env.googleClientId);
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: env.googleClientId,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.sub || !payload.email || payload.email_verified !== true) {
      throw new UnauthorizedError('Google account email could not be verified.');
    }
    return {
      sub: payload.sub,
      email: payload.email.trim().toLowerCase(),
      emailVerified: true,
      name: payload.name,
      picture: payload.picture,
    };
  } catch (err) {
    if (err instanceof UnauthorizedError || err instanceof ServiceUnavailableError) {
      throw err;
    }
    throw new UnauthorizedError('Invalid or expired Google Sign-In credential.');
  }
}

export interface HydratedStudentBundle {
  student: {
    id: string;
    name: string;
    email: string;
    ageOrDob?: string | null;
    isUnder18: boolean;
    guardianAssisted: boolean;
    guardianName?: string | null;
    guardianRelation?: string | null;
    guardianContact?: string | null;
    guardianConsentAccepted: boolean;
    category: 'early' | 'school' | 'puc';
    classLevel: string;
    board: string;
    stream?: string | null;
    scienceCombo?: string | null;
    language: string;
    xp: number;
    stars: number;
    streakDays: number;
    avatarColor?: string | null;
    onboarded: boolean;
  };
  progress: {
    completedEarlyIds: string[];
    completedChapterIds: string[];
    passedQuizChapterIds: string[];
    passedRoadmapKeys: string[];
    earnedBadgeIds: string[];
    bookmarkedResourceIds: string[];
    quizScores: Record<string, number>;
    weeklyProgress: { day: string; studyMinutes: number; chaptersCompleted: number; progressScore: number }[];
    apexMasteryHistory?: unknown[];
    studySecondsBySubject: Record<string, number>;
    autoGameInviteCount: number;
    rewardedIds: string[];
    dailyStarsEarned: number;
    weeklyStarsEarned: number;
    lastRewardDate: string;
    studyTasks: { id: string; title: string; subject: string; due: string; completed: boolean }[];
    calendarEvents: {
      id: string;
      date: string;
      title: string;
      type: string;
      subject: string;
      completed: boolean;
    }[];
  };
}

export async function getStudentBundleById(studentId: string): Promise<HydratedStudentBundle> {
  const row = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      profile: true,
      preferences: true,
      guardianConsent: true,
      progress: true,
      rewardClaims: { select: { rewardKey: true } },
      studySessions: { select: { subjectName: true, activeSeconds: true } },
      studyTasks: { orderBy: { createdAt: 'desc' } },
      calendarEvents: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!row || !row.profile || !row.preferences) {
    throw new NotFoundError('Student account profile not found');
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const studySecondsBySubject: Record<string, number> = {};
  for (const s of row.studySessions) {
    studySecondsBySubject[s.subjectName] = (studySecondsBySubject[s.subjectName] || 0) + s.activeSeconds;
  }

  const prog = row.progress;
  const stage =
    row.preferences.educationStage === 'early' ||
    row.preferences.educationStage === 'puc'
      ? row.preferences.educationStage
      : 'school';

  return {
    student: {
      id: row.id,
      name: row.profile.fullName,
      email: row.email,
      ageOrDob: row.profile.ageOrDob,
      isUnder18: row.profile.isUnder18,
      guardianAssisted: row.guardianConsent?.guardianAssisted ?? true,
      guardianName: row.guardianConsent?.guardianName,
      guardianRelation: row.guardianConsent?.guardianRelation,
      guardianContact: row.guardianConsent?.guardianContact,
      guardianConsentAccepted: row.guardianConsent?.consentAccepted ?? false,
      category: stage,
      classLevel: row.preferences.classLevel,
      board: row.preferences.board,
      stream: row.preferences.stream,
      scienceCombo: row.preferences.scienceCombo,
      language: row.preferences.preferredLanguage,
      xp: row.profile.xp,
      stars: row.profile.stars,
      streakDays: row.profile.streakDays,
      avatarColor: row.profile.avatarColor,
      onboarded: row.preferences.onboarded,
    },
    progress: {
      completedEarlyIds: (prog?.completedEarlyIds as string[]) || [],
      completedChapterIds: (prog?.completedChapterIds as string[]) || [],
      passedQuizChapterIds: (prog?.passedQuizChapterIds as string[]) || [],
      passedRoadmapKeys: (prog?.passedRoadmapKeys as string[]) || [],
      earnedBadgeIds: (prog?.earnedBadgeIds as string[]) || [],
      bookmarkedResourceIds: (prog?.bookmarkedResourceIds as string[]) || [],
      quizScores: (prog?.quizScores as Record<string, number>) || {},
      weeklyProgress:
        (prog?.weeklyProgress as {
          day: string;
          studyMinutes: number;
          chaptersCompleted: number;
          progressScore: number;
        }[]) || [],
      apexMasteryHistory: (prog?.apexMasteryHistory as unknown[]) || [],
      studySecondsBySubject,
      autoGameInviteCount: prog?.autoGameInviteCount ?? 0,
      rewardedIds: row.rewardClaims.map((r) => r.rewardKey),
      dailyStarsEarned: row.profile.lastRewardOn === todayIso ? row.profile.dailyStars : 0,
      weeklyStarsEarned: row.profile.weeklyStars,
      lastRewardDate: row.profile.lastRewardOn || todayIso,
      studyTasks: row.studyTasks.map((t) => ({
        id: t.id,
        title: t.title,
        subject: t.subject,
        due: t.due,
        completed: t.completed,
      })),
      calendarEvents: row.calendarEvents.map((ev) => ({
        id: ev.id,
        date: ev.date,
        title: ev.title,
        type: ev.eventType,
        subject: ev.subject,
        completed: ev.completed,
      })),
    },
  };
}

export async function registerStudentAccount(input: {
  email: string;
  password: string;
  name: string;
  ageOrDob?: string;
  isUnder18: boolean;
  guardianAssisted: boolean;
  guardianName?: string;
  guardianRelation?: string;
  guardianContact?: string;
  guardianConsentAccepted: boolean;
  category: 'early' | 'school' | 'puc';
  classLevel: string;
  board: string;
  stream?: string;
  scienceCombo?: string;
  language: string;
  onboarded: boolean;
}) {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.student.findUnique({ where: { email } });
  if (existing) {
    throw new ConflictError('An account with this email already exists');
  }

  if (input.isUnder18 && !input.guardianConsentAccepted) {
    throw new BadRequestError(
      'Parent or legal guardian consent is required for under-18 student registration.'
    );
  }

  const passwordHash = await hashPassword(input.password);
  const todayIso = new Date().toISOString().slice(0, 10);

  const created = await prisma.student.create({
    data: {
      email,
      passwordHash,
      role: 'student',
      lastLoginAt: new Date(),
      profile: {
        create: {
          fullName: input.name.trim(),
          ageOrDob: input.ageOrDob?.trim() || null,
          isUnder18: input.isUnder18,
          xp: 100,
          stars: 5,
          streakDays: 1,
          dailyStars: 0,
          weeklyStars: 0,
          lastRewardOn: todayIso,
        },
      },
      preferences: {
        create: {
          educationStage: input.category,
          classLevel: input.classLevel,
          board: input.board,
          stream: input.category === 'puc' ? input.stream || 'Science' : null,
          scienceCombo:
            input.category === 'puc' && input.stream === 'Science'
              ? input.scienceCombo || 'PCMB'
              : null,
          preferredLanguage: input.language,
          onboarded: input.onboarded,
        },
      },
      guardianConsent: {
        create: {
          guardianAssisted: input.guardianAssisted,
          guardianName: input.guardianName?.trim() || null,
          guardianRelation: input.guardianRelation || null,
          guardianContact: input.guardianContact?.trim() || null,
          consentAccepted: input.guardianConsentAccepted,
          consentedAt: input.guardianConsentAccepted ? new Date() : null,
        },
      },
      progress: {
        create: {
          completedEarlyIds: [],
          completedChapterIds: [],
          passedQuizChapterIds: [],
          passedRoadmapKeys: [],
          earnedBadgeIds: [],
          bookmarkedResourceIds: [],
          quizScores: {},
          weeklyProgress: DEFAULT_WEEKLY_PROGRESS,
        },
      },
    },
  });

  const token = signAccessToken({ sub: created.id, email: created.email, role: 'student' });
  const bundle = await getStudentBundleById(created.id);
  return { token, ...bundle };
}

export async function loginStudentAccount(input: {
  email: string;
  password: string;
  category?: 'early' | 'school' | 'puc';
  classLevel?: string;
  board?: string;
  stream?: string;
  scienceCombo?: string;
  language?: string;
}) {
  const email = input.email.trim().toLowerCase();
  const student = await prisma.student.findUnique({ where: { email } });
  if (!student || !student.isActive) {
    throw new UnauthorizedError('Invalid email or password');
  }

  if (!student.passwordHash) {
    throw new UnauthorizedError(
      'This account uses Google Sign-In. Please click "Continue with Google" to log in.'
    );
  }

  const ok = await verifyPassword(input.password, student.passwordHash);
  if (!ok) {
    throw new UnauthorizedError('Invalid email or password');
  }

  await prisma.student.update({
    where: { id: student.id },
    data: { lastLoginAt: new Date() },
  });

  if (input.category || input.classLevel || input.board || input.stream || input.language) {
    await prisma.studentPreferences.update({
      where: { studentId: student.id },
      data: {
        ...(input.category ? { educationStage: input.category } : {}),
        ...(input.classLevel ? { classLevel: input.classLevel } : {}),
        ...(input.board ? { board: input.board } : {}),
        ...(input.category === 'puc' && input.stream
          ? {
              stream: input.stream,
              scienceCombo: input.stream === 'Science' ? input.scienceCombo || 'PCMB' : null,
            }
          : input.category && input.category !== 'puc'
            ? { stream: null, scienceCombo: null }
            : {}),
        ...(input.language ? { preferredLanguage: input.language } : {}),
        onboarded: true,
      },
    });
  }

  const token = signAccessToken({ sub: student.id, email: student.email, role: 'student' });
  const bundle = await getStudentBundleById(student.id);
  return { token, ...bundle };
}

export async function authenticateWithGoogle(input: {
  credential: string;
  ageOrDob?: string;
  isUnder18?: boolean;
  guardianAssisted?: boolean;
  guardianName?: string;
  guardianRelation?: string;
  guardianContact?: string;
  guardianConsentAccepted?: boolean;
  category?: 'early' | 'school' | 'puc';
  classLevel?: string;
  board?: string;
  stream?: string;
  scienceCombo?: string;
  language?: string;
}): Promise<
  | {
      requiresOnboarding: true;
      isNewAccount: true;
      googleProfile: { email: string; name: string; picture: string | null };
    }
  | ({
      requiresOnboarding: false;
      isNewAccount: boolean;
      token: string;
    } & HydratedStudentBundle)
> {
  const verified = await verifyGoogleCredential(input.credential);
  if (!verified.emailVerified || !verified.sub || !verified.email) {
    throw new UnauthorizedError('Google account verification failed.');
  }

  const email = verified.email.trim().toLowerCase();
  const existing = await prisma.student.findFirst({
    where: {
      OR: [{ googleId: verified.sub }, { email }],
    },
    include: {
      preferences: true,
      guardianConsent: true,
    },
  });

  if (existing) {
    if (!existing.isActive) {
      throw new UnauthorizedError('Student account is disabled.');
    }

    await prisma.student.update({
      where: { id: existing.id },
      data: {
        googleId: existing.googleId || verified.sub,
        authProvider: existing.passwordHash ? 'both' : 'google',
        avatarUrl: verified.picture || existing.avatarUrl,
        lastLoginAt: new Date(),
      },
    });

    const token = signAccessToken({ sub: existing.id, email: existing.email, role: 'student' });
    const bundle = await getStudentBundleById(existing.id);
    return {
      requiresOnboarding: false,
      isNewAccount: false,
      token,
      ...bundle,
    };
  }

  // New Google Student Registration: enforce under-18 guardian consent & stage/class/board selection
  const isUnder18 = input.isUnder18 ?? true;
  if (!input.category || !input.classLevel || (isUnder18 && !input.guardianConsentAccepted)) {
    return {
      requiresOnboarding: true,
      isNewAccount: true,
      googleProfile: {
        email,
        name: (verified.name || email.split('@')[0]).trim(),
        picture: verified.picture || null,
      },
    };
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const fullName = (verified.name || email.split('@')[0]).trim();

  const created = await prisma.student.create({
    data: {
      email,
      passwordHash: null,
      googleId: verified.sub,
      authProvider: 'google',
      avatarUrl: verified.picture || null,
      role: 'student',
      lastLoginAt: new Date(),
      profile: {
        create: {
          fullName,
          ageOrDob: input.ageOrDob?.trim() || null,
          isUnder18,
          xp: 100,
          stars: 5,
          streakDays: 1,
          dailyStars: 0,
          weeklyStars: 0,
          lastRewardOn: todayIso,
        },
      },
      preferences: {
        create: {
          educationStage: input.category,
          classLevel: input.classLevel,
          board: input.board || (input.category === 'puc' ? 'Karnataka State Board' : 'CBSE'),
          stream: input.category === 'puc' ? input.stream || 'Science' : null,
          scienceCombo:
            input.category === 'puc' && (input.stream || 'Science') === 'Science'
              ? input.scienceCombo || 'PCMB'
              : null,
          preferredLanguage: input.language || 'English',
          onboarded: true,
        },
      },
      guardianConsent: {
        create: {
          guardianAssisted: input.guardianAssisted ?? isUnder18,
          guardianName: input.guardianName?.trim() || null,
          guardianRelation: input.guardianRelation || null,
          guardianContact: input.guardianContact?.trim() || null,
          consentAccepted: isUnder18 ? Boolean(input.guardianConsentAccepted) : true,
          consentedAt:
            (isUnder18 && input.guardianConsentAccepted) || !isUnder18 ? new Date() : null,
        },
      },
      progress: {
        create: {
          completedEarlyIds: [],
          completedChapterIds: [],
          passedQuizChapterIds: [],
          passedRoadmapKeys: [],
          earnedBadgeIds: [],
          bookmarkedResourceIds: [],
          quizScores: {},
          weeklyProgress: DEFAULT_WEEKLY_PROGRESS,
        },
      },
    },
  });

  const token = signAccessToken({ sub: created.id, email: created.email, role: 'student' });
  const bundle = await getStudentBundleById(created.id);
  return {
    requiresOnboarding: false,
    isNewAccount: true,
    token,
    ...bundle,
  };
}
