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

export async function fetchFacultyAnalytics() {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('topic_progress').select('*');
    if (error) throw error;
    const topics = (data || []).map((row) => ({
      id: row.id,
      subject: row.subject,
      topic: row.topic,
      masteryScore: Number(row.mastery_score),
      attemptsCount: row.attempts_count,
    }));
    return {
      dataSource: 'supabase',
      trend: MOCK_SCORE_TREND,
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
