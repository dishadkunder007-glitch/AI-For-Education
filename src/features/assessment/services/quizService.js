import supabase, { isSupabaseConfigured } from '../../../config/supabaseClient';
import { calculateQuizScore } from './gradingService';
import {
  ASSESSMENT_TYPES,
  QUIZ_MODES,
  QUIZ_STATUSES,
  stripAnswerKeysForStudent,
  validateAiQuestionsResponse,
} from '../utils/quizHelpers';

/**
 * Mock dataset used ONLY when Supabase is not configured for local UI preview.
 */
const MOCK_QUIZZES = [
  {
    id: 'mock-quiz-1',
    title: 'Fractions Basics (Practice)',
    subject: 'Mathematics',
    topic: 'Fractions',
    learningLevel: 'Primary',
    timeLimitSeconds: 300,
    mode: QUIZ_MODES.STANDARD,
    assessmentType: ASSESSMENT_TYPES.PRACTICE,
    status: QUIZ_STATUSES.PUBLISHED,
    createdBy: 'mock-faculty-1',
    questions: [
      {
        id: 'mock-q-1',
        prompt: 'What is 1/2 + 1/4?',
        options: [
          { id: 'a', text: '3/4' },
          { id: 'b', text: '2/6' },
          { id: 'c', text: '1/3' },
          { id: 'd', text: '1' },
        ],
        correctOptionId: 'a',
        explanation: '1/2 is equivalent to 2/4, and 2/4 + 1/4 = 3/4.',
        conceptTag: 'Equivalent Fractions',
        orderIndex: 0,
        points: 1,
      },
      {
        id: 'mock-q-2',
        prompt: 'Which fraction is equivalent to 2/4?',
        options: [
          { id: 'a', text: '1/4' },
          { id: 'b', text: '1/2' },
          { id: 'c', text: '3/4' },
          { id: 'd', text: '2/3' },
        ],
        correctOptionId: 'b',
        explanation: 'Dividing numerator and denominator of 2/4 by 2 gives 1/2.',
        conceptTag: 'Simplifying Fractions',
        orderIndex: 1,
        points: 1,
      },
    ],
  },
  {
    id: 'mock-quiz-2',
    title: 'Newton’s Laws Rapid Fire',
    subject: 'Physics',
    topic: 'Laws of Motion',
    learningLevel: 'High School',
    timeLimitSeconds: 60,
    rapidFireSeconds: 12,
    mode: QUIZ_MODES.RAPID_FIRE,
    assessmentType: ASSESSMENT_TYPES.FORMAL,
    status: QUIZ_STATUSES.PUBLISHED,
    createdBy: 'mock-faculty-1',
    questions: [
      {
        id: 'mock-q-3',
        prompt: 'Which law defines inertia?',
        options: [
          { id: 'a', text: 'First Law' },
          { id: 'b', text: 'Second Law' },
          { id: 'c', text: 'Third Law' },
          { id: 'd', text: 'Law of Gravitation' },
        ],
        correctOptionId: 'a',
        explanation: 'Newton’s First Law states that an object remains at rest or uniform motion unless acted on by a net force.',
        conceptTag: 'Inertia',
        orderIndex: 0,
        points: 1,
      },
      {
        id: 'mock-q-4',
        prompt: 'What is the SI unit of force?',
        options: [
          { id: 'a', text: 'Joule' },
          { id: 'b', text: 'Watt' },
          { id: 'c', text: 'Newton' },
          { id: 'd', text: 'Pascal' },
        ],
        correctOptionId: 'c',
        explanation: 'Force is measured in Newtons (kg·m/s²).',
        conceptTag: 'Force & Units',
        orderIndex: 1,
        points: 1,
      },
    ],
  },
];

let mockQuizStore = [...MOCK_QUIZZES];

const STUDENT_QUIZ_LIST_SELECT =
  'id, title, subject, topic, learning_level, time_limit_seconds, mode, assessment_type, status, created_by, questions(id, quiz_id, prompt, options, concept_tag, order_index, points)';

/**
 * Fetches quizzes. Uses Supabase when configured; otherwise returns clearly marked mock data.
 * Student-facing requests (`forStudent: true`) never request `correct_option_id` from Supabase.
 */
export async function fetchQuizzes({ learningLevel, status, forStudent = true } = {}) {
  if (isSupabaseConfigured && supabase) {
    const selectColumns = forStudent ? STUDENT_QUIZ_LIST_SELECT : '*, questions(*)';
    let query = supabase.from('quizzes').select(selectColumns);
    if (learningLevel) query = query.eq('learning_level', learningLevel);
    if (status) query = query.eq('status', status);

    const { data, error } = await query;
    if (error) throw error;
    const quizzes = (data || []).map((q) => (forStudent ? stripAnswerKeysForStudent(q) : q));
    return { dataSource: 'supabase', quizzes };
  }

  const filtered = mockQuizStore
    .filter((q) => {
      if (learningLevel && q.learningLevel !== learningLevel) return false;
      if (status && q.status !== status) return false;
      return true;
    })
    .map((q) => (forStudent ? stripAnswerKeysForStudent(q) : q));

  return { dataSource: 'mock', quizzes: filtered };
}

/**
 * Fetches a single quiz. Student-facing requests never select `correct_option_id`
 * from Supabase and also strip answer keys as defense-in-depth.
 */
export async function fetchQuizById(quizId, { forStudent = true } = {}) {
  let quiz = null;
  let dataSource = 'mock';

  if (isSupabaseConfigured && supabase) {
    const selectColumns = forStudent ? STUDENT_QUIZ_LIST_SELECT : '*, questions(*)';
    const { data, error } = await supabase
      .from('quizzes')
      .select(selectColumns)
      .eq('id', quizId)
      .single();
    if (error) throw error;
    quiz = data;
    dataSource = 'supabase';
  } else {
    quiz = mockQuizStore.find((q) => q.id === quizId) || null;
  }

  return {
    dataSource,
    quiz: forStudent ? stripAnswerKeysForStudent(quiz) : quiz,
  };
}

/**
 * Saves a quiz as a draft (or updates an existing draft).
 */
export async function saveQuizDraft(draft) {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('quizzes').upsert(draft).select().single();
    if (error) throw error;
    return { dataSource: 'supabase', quiz: data };
  }

  const id = draft.id || `mock-quiz-${Date.now()}`;
  const saved = {
    ...draft,
    id,
    status: draft.status || QUIZ_STATUSES.DRAFT,
  };
  const existingIdx = mockQuizStore.findIndex((q) => q.id === id);
  if (existingIdx >= 0) {
    mockQuizStore[existingIdx] = saved;
  } else {
    mockQuizStore = [saved, ...mockQuizStore];
  }
  return { dataSource: 'mock', quiz: saved };
}

/**
 * Updates quiz publication status (`published` or `archived`).
 */
export async function updateQuizStatus(quizId, status) {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('quizzes')
      .update({ status })
      .eq('id', quizId)
      .select()
      .single();
    if (error) throw error;
    return { dataSource: 'supabase', quiz: data };
  }

  mockQuizStore = mockQuizStore.map((q) => (q.id === quizId ? { ...q, status } : q));
  return {
    dataSource: 'mock',
    quiz: mockQuizStore.find((q) => q.id === quizId) || null,
  };
}

/**
 * Submits a quiz attempt.
 * - Live mode: invokes Member 3's trusted server-side `submit_quiz_attempt` RPC.
 * - Local UI preview mode (no Supabase): runs local mock grading and flags `dataSource: 'mock'`.
 */
export async function submitQuizAttempt({ attemptId, clientAttemptId, quiz, answers }) {
  if (isSupabaseConfigured && supabase) {
    const formattedAnswers = Object.entries(answers || {}).map(([questionId, selectedOptionId]) => ({
      question_id: questionId,
      selected_option_id: selectedOptionId,
    }));

    const { data, error } = await supabase.rpc('submit_quiz_attempt', {
      p_attempt_id: attemptId,
      p_client_attempt_id: clientAttemptId || null,
      p_answers: formattedAnswers,
    });
    if (error) throw error;
    return { dataSource: 'supabase', result: data };
  }

  // Local mock preview only — never trusted in production
  const fullQuiz = mockQuizStore.find((q) => q.id === quiz?.id) || quiz;
  const graded = calculateQuizScore(fullQuiz?.questions || [], answers);
  return {
    dataSource: 'mock',
    result: {
      attemptId: attemptId || `mock-attempt-${Date.now()}`,
      quizId: fullQuiz?.id,
      quizTitle: fullQuiz?.title,
      assessmentType: fullQuiz?.assessmentType,
      ...graded,
      submittedAt: new Date().toISOString(),
    },
  };
}

/**
 * Requests AI-generated questions through Member 1's `aiAdapter` contract.
 * Validates structure before returning to the faculty review screen.
 */
export async function requestAiQuestions(params, aiAdapter) {
  const safeParams = {
    ...params,
    learningLevel: params?.learningLevel || 'Primary',
    safeContentFilterEnabled: params?.safeContentFilterEnabled !== false,
  };

  if (typeof aiAdapter?.generateQuestions === 'function') {
    const raw = await aiAdapter.generateQuestions(safeParams);
    const validation = validateAiQuestionsResponse(raw);
    return {
      dataSource: 'ai_adapter',
      ...validation,
    };
  }

  // Clearly labeled mock AI response for local faculty review UI preview
  const count = Math.min(3, Math.max(1, Number(params?.count) || 2));
  const topic = params?.topic || 'General Concept';
  const mockPayload = {
    questions: Array.from({ length: count }, (_, idx) => ({
      prompt: `[Mock AI Draft ${idx + 1}] Which statement best describes ${topic}?`,
      options: [
        { id: 'a', text: `Core principle of ${topic}` },
        { id: 'b', text: 'Unrelated distractor option' },
        { id: 'c', text: 'Common misconception' },
        { id: 'd', text: 'None of the above' },
      ],
      correctOptionId: 'a',
      explanation: `This is a mock AI-generated explanation for ${topic} (${params?.learningLevel || 'Primary'}).`,
      conceptTag: topic,
      points: 1,
    })),
  };

  return {
    dataSource: 'mock',
    ...validateAiQuestionsResponse(mockPayload),
  };
}
