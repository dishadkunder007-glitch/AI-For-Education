import { prisma } from '../database/prismaClient.js';
import { getStudentBundleById } from './authService.js';
import { StudentAcademicContext } from '../models/types.js';

export async function updateStudentProfile(
  studentId: string,
  data: { name?: string; ageOrDob?: string; avatarColor?: string }
) {
  await prisma.studentProfile.update({
    where: { studentId },
    data: {
      ...(data.name ? { fullName: data.name.trim() } : {}),
      ...(data.ageOrDob !== undefined ? { ageOrDob: data.ageOrDob } : {}),
      ...(data.avatarColor !== undefined ? { avatarColor: data.avatarColor } : {}),
    },
  });
  return getStudentBundleById(studentId);
}

export async function updateStudentPreferences(
  studentId: string,
  prefs: {
    category?: 'early' | 'school' | 'puc';
    classLevel?: string;
    board?: string;
    stream?: string | null;
    scienceCombo?: string | null;
    language?: string;
    onboarded?: boolean;
  }
) {
  await prisma.studentPreferences.update({
    where: { studentId },
    data: {
      ...(prefs.category ? { educationStage: prefs.category } : {}),
      ...(prefs.classLevel ? { classLevel: prefs.classLevel } : {}),
      ...(prefs.board ? { board: prefs.board } : {}),
      ...(prefs.stream !== undefined ? { stream: prefs.stream } : {}),
      ...(prefs.scienceCombo !== undefined ? { scienceCombo: prefs.scienceCombo } : {}),
      ...(prefs.language ? { preferredLanguage: prefs.language } : {}),
      ...(prefs.onboarded !== undefined ? { onboarded: prefs.onboarded } : {}),
    },
  });
  return getStudentBundleById(studentId);
}

export async function getStudentAcademicContext(
  studentId: string,
  overrides?: {
    subject?: string;
    chapter?: string;
    topic?: string;
    activity?: string;
    language?: string;
    classLevel?: string;
    stream?: string;
    board?: string;
  }
): Promise<StudentAcademicContext> {
  const row = await prisma.student.findUniqueOrThrow({
    where: { id: studentId },
    include: { profile: true, preferences: true },
  });

  const stage =
    row.preferences?.educationStage === 'early' || row.preferences?.educationStage === 'puc'
      ? row.preferences.educationStage
      : 'school';

  return {
    studentId,
    name: row.profile?.fullName || 'Learner',
    isUnder18: row.profile?.isUnder18 ?? true,
    educationStage: stage,
    classLevel: overrides?.classLevel || row.preferences?.classLevel || 'Class 8',
    board: overrides?.board || row.preferences?.board || 'CBSE',
    stream: overrides?.stream ?? row.preferences?.stream,
    scienceCombo: row.preferences?.scienceCombo,
    preferredLanguage: overrides?.language || row.preferences?.preferredLanguage || 'English',
    activeSubject: overrides?.subject,
    activeChapter: overrides?.chapter,
    activeTopic: overrides?.topic,
    activeActivity: overrides?.activity,
  };
}

export async function getPrivacySafeLeaderboard(classLevel?: string) {
  const rows = await prisma.studentProfile.findMany({
    where: classLevel ? { student: { preferences: { classLevel } } } : undefined,
    orderBy: [{ stars: 'desc' }, { xp: 'desc' }],
    take: 10,
    include: {
      student: {
        select: {
          id: true,
          preferences: { select: { classLevel: true, educationStage: true } },
        },
      },
    },
  });

  return rows.map((r, idx) => {
    const parts = r.fullName.trim().split(/\s+/);
    const displayName =
      parts.length <= 1 ? parts[0] : `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
    return {
      rank: idx + 1,
      displayName,
      classLevel: r.student.preferences?.classLevel || 'Student',
      stage: r.student.preferences?.educationStage || 'school',
      stars: r.stars,
      dailyStars: r.dailyStars,
      weeklyStars: r.weeklyStars,
      xp: r.xp,
    };
  });
}
