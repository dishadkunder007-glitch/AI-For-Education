import { describe, expect, it, vi } from 'vitest';
import {
  calculateQuizScore,
  getPracticeFeedback,
} from '../../src/features/assessment/services/gradingService';
import { fetchQuizById, fetchQuizzes } from '../../src/features/assessment/services/quizService';
import {
  ASSESSMENT_TYPES,
  stripAnswerKeysForStudent,
} from '../../src/features/assessment/utils/quizHelpers';

describe('gradingService', () => {
  it('calculates score, points, and percentage for objective questions', () => {
    const questions = [
      { id: 'q1', correctOptionId: 'a', points: 2 },
      { id: 'q2', correctOptionId: 'b', points: 1 },
    ];
    const answers = { q1: 'a', q2: 'c' };

    const result = calculateQuizScore(questions, answers);
    expect(result.score).toBe(1);
    expect(result.total).toBe(2);
    expect(result.earnedPoints).toBe(2);
    expect(result.maxPoints).toBe(3);
    expect(result.percentage).toBe(50);
  });

  it('uses Member 1 AI adapter for practice feedback when available and falls back safely', async () => {
    const question = {
      id: 'q1',
      prompt: 'What is 1/2 + 1/4?',
      options: [
        { id: 'a', text: '3/4' },
        { id: 'b', text: '2/6' },
      ],
      correctOptionId: 'a',
      explanation: 'Fallback explanation from quiz content.',
      conceptTag: 'Fractions',
    };

    const aiAdapter = {
      explainAnswer: vi.fn().mockResolvedValue({ explanation: 'AI explanation.' }),
    };
    const aiResult = await getPracticeFeedback({
      question,
      selectedOptionId: 'b',
      learningLevel: 'Primary',
      aiAdapter,
    });
    expect(aiResult).toEqual({ explanation: 'AI explanation.', source: 'ai' });
    expect(aiAdapter.explainAnswer).toHaveBeenCalledWith(
      expect.objectContaining({
        learningLevel: 'Primary',
        safeContentFilterEnabled: true,
      })
    );

    const failingAdapter = {
      explainAnswer: vi.fn().mockRejectedValue(new Error('Service down')),
    };
    const fallbackResult = await getPracticeFeedback({
      question,
      selectedOptionId: 'b',
      learningLevel: 'Primary',
      aiAdapter: failingAdapter,
    });
    expect(fallbackResult).toEqual({
      explanation: 'Fallback explanation from quiz content.',
      source: 'quiz_content',
    });
  });

  it('strips answer keys for formal assessments before submission', () => {
    const formalQuiz = {
      id: 'quiz-formal',
      assessmentType: ASSESSMENT_TYPES.FORMAL,
      questions: [{ id: 'q1', prompt: 'Q1', options: [], correctOptionId: 'a' }],
    };

    const safeQuiz = stripAnswerKeysForStudent(formalQuiz);
    expect(safeQuiz.questions[0].correctOptionId).toBeUndefined();
  });

  it('never returns formal answer keys in student-facing fetchQuizzes or fetchQuizById, while preserving faculty access', async () => {
    const studentList = await fetchQuizzes({ forStudent: true });
    const studentFormal = studentList.quizzes.find(
      (q) => q.assessmentType === ASSESSMENT_TYPES.FORMAL
    );
    expect(studentFormal).toBeDefined();
    studentFormal.questions.forEach((q) => {
      expect(q.correctOptionId).toBeUndefined();
    });

    const studentDetail = await fetchQuizById(studentFormal.id, { forStudent: true });
    studentDetail.quiz.questions.forEach((q) => {
      expect(q.correctOptionId).toBeUndefined();
    });

    const facultyList = await fetchQuizzes({ forStudent: false });
    const facultyFormal = facultyList.quizzes.find((q) => q.id === studentFormal.id);
    expect(facultyFormal.questions[0].correctOptionId).toBeDefined();
  });
});
