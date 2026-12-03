import supabase, { isSupabaseConfigured } from '../../../config/supabaseClient';
import { identifyWeakTopics, recommendNextTopics } from './masteryService';

const MOCK_TOPIC_PROGRESS = [
  { id: 'tp-1', subject: 'Mathematics', topic: 'Number Sense', masteryScore: 84, attemptsCount: 4 },
  { id: 'tp-2', subject: 'Mathematics', topic: 'Fractions', masteryScore: 52, attemptsCount: 3 },
  { id: 'tp-3', subject: 'Mathematics', topic: 'Decimals', masteryScore: 48, attemptsCount: 2 },
  { id: 'tp-4', subject: 'Science', topic: 'Force & Motion', masteryScore: 58, attemptsCount: 2 },
  { id: 'tp-5', subject: 'Science', topic: 'Plant Biology', masteryScore: 76, attemptsCount: 3 },
];

const MOCK_SCORE_TREND = [
  { label: 'Quiz 1', score: 62 },
  { label: 'Quiz 2', score: 55 },
  { label: 'Quiz 3', score: 70 },
  { label: 'Quiz 4', score: 78 },
  { label: 'Quiz 5', score: 82 },
];

const MOCK_RECENT_ACTIVITY = [
  { id: 'act-1', title: 'Fractions Basics (Practice)', score: '52%', date: 'Today' },
  { id: 'act-2', title: 'Plant Biology Check', score: '76%', date: 'Yesterday' },
  { id: 'act-3', title: 'Number Sense Quiz', score: '84%', date: '3 days ago' },
];

const PREREQUISITE_ORDER = ['Number Sense', 'Fractions', 'Decimals', 'Force & Motion'];

export async function fetchStudentProgress(studentId) {
  if (isSupabaseConfigured && supabase && studentId) {
    const [progressRes, attemptsRes] = await Promise.all([
      supabase.from('topic_progress').select('*').eq('student_id', studentId),
      supabase
        .from('quiz_attempts')
        .select('id, quiz_id, percentage, submitted_at, status')
        .eq('student_id', studentId)
        .eq('status', 'submitted')
        .order('submitted_at', { ascending: true }),
    ]);

    if (progressRes.error) throw progressRes.error;
    if (attemptsRes.error) throw attemptsRes.error;

    const topics = (progressRes.data || []).map((row) => ({
      id: row.id,
      subject: row.subject,
      topic: row.topic,
      masteryScore: Number(row.mastery_score),
      attemptsCount: row.attempts_count,
    }));

    const trend = (attemptsRes.data || []).map((a, idx) => ({
      label: `Attempt ${idx + 1}`,
      score: Number(a.percentage) || 0,
    }));

    return {
      dataSource: 'supabase',
      trend,
      topics,
      weakTopics: identifyWeakTopics(topics),
      recommendedTopics: recommendNextTopics(topics, PREREQUISITE_ORDER, 3),
      recentActivity: (attemptsRes.data || [])
        .slice(-5)
        .reverse()
        .map((a) => ({
          id: a.id,
          title: `Quiz ${a.quiz_id}`,
          score: `${a.percentage ?? 0}%`,
          date: a.submitted_at ? new Date(a.submitted_at).toLocaleDateString() : '-',
        })),
      completedCount: attemptsRes.data?.length || 0,
    };
  }

  return {
    dataSource: 'mock',
    trend: MOCK_SCORE_TREND,
    topics: MOCK_TOPIC_PROGRESS,
    weakTopics: identifyWeakTopics(MOCK_TOPIC_PROGRESS),
    recommendedTopics: recommendNextTopics(MOCK_TOPIC_PROGRESS, PREREQUISITE_ORDER, 3),
    recentActivity: MOCK_RECENT_ACTIVITY,
    completedCount: 5,
  };
}

/**
 * Aggregates student `topic_progress` rows by `(subject, topic)` for faculty cohort views.
 */
export function aggregateFacultyTopicProgress(rows = []) {
  const groups = new Map();

  for (const row of rows) {
    const subject = row.subject || 'General';
    const topic = row.topic || 'General';
    const key = `${subject}::${topic}`;
    const score = Number(row.mastery_score ?? row.masteryScore) || 0;
    const attempts = Number(row.attempts_count ?? row.attemptsCount) || 0;

    if (!groups.has(key)) {
      groups.set(key, {
        id: key,
        subject,
        topic,
        totalScore: 0,
        studentCount: 0,
        attemptsCount: 0,
      });
    }

    const entry = groups.get(key);
    entry.totalScore += score;
    entry.studentCount += 1;
    entry.attemptsCount += attempts;
  }

  return Array.from(groups.values()).map((entry) => ({
    id: entry.id,
    subject: entry.subject,
    topic: entry.topic,
    masteryScore: Math.round((entry.totalScore / entry.studentCount) * 10) / 10,
    attemptsCount: entry.attemptsCount,
  }));
}

/**
 * Builds a cohort score trend from submitted `quiz_attempts` rows, grouped by submission date.
 */
export function buildCohortScoreTrend(attempts = []) {
  if (!attempts.length) return [];
  const byDate = new Map();

  for (const attempt of attempts) {
    const label = attempt.submitted_at
      ? new Date(attempt.submitted_at).toLocaleDateString()
      : 'Session';
    const score = Number(attempt.percentage) || 0;

    if (!byDate.has(label)) {
      byDate.set(label, { label, total: 0, count: 0 });
    }
    const entry = byDate.get(label);
    entry.total += score;
    entry.count += 1;
  }

  return Array.from(byDate.values()).map((entry) => ({
    label: entry.label,
    score: Math.round((entry.total / entry.count) * 10) / 10,
  }));
}

export async function fetchFacultyAnalytics() {
  if (isSupabaseConfigured && supabase) {
    const [progressRes, attemptsRes] = await Promise.all([
      supabase.from('topic_progress').select('*'),
      supabase
        .from('quiz_attempts')
        .select('id, percentage, submitted_at, status')
        .eq('status', 'submitted')
        .order('submitted_at', { ascending: true }),
    ]);

    if (progressRes.error) throw progressRes.error;
    if (attemptsRes.error) throw attemptsRes.error;

    const topics = aggregateFacultyTopicProgress(progressRes.data || []);
    const trend = buildCohortScoreTrend(attemptsRes.data || []);

    return {
      dataSource: 'supabase',
      trend,
      topics,
      weakTopics: identifyWeakTopics(topics),
    };
  }

  return {
    dataSource: 'mock',
    trend: MOCK_SCORE_TREND,
    topics: MOCK_TOPIC_PROGRESS,
    weakTopics: identifyWeakTopics(MOCK_TOPIC_PROGRESS),
  };
}

export async function fetchParentProgress(studentId) {
  return fetchStudentProgress(studentId);
}
