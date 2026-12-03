import { describe, expect, it } from 'vitest';
import {
  canManageQuiz,
  formatDuration,
  validateAiQuestionsResponse,
} from '../../src/features/assessment/utils/quizHelpers';

describe('quizHelpers', () => {
  it('formats seconds into mm:ss', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(600)).toBe('10:00');
  });

  it('validates Member 1 AI question payloads', () => {
    const valid = validateAiQuestionsResponse({
      questions: [
        {
          prompt: 'Sample?',
          options: [
            { id: 'a', text: 'Yes' },
            { id: 'b', text: 'No' },
          ],
          correctOptionId: 'a',
        },
      ],
    });
    expect(valid.valid).toBe(true);
    expect(valid.questions).toHaveLength(1);

    const invalid = validateAiQuestionsResponse({ questions: [] });
    expect(invalid.valid).toBe(false);
  });

  it('checks modular faculty quiz ownership rules', () => {
    expect(canManageQuiz({ role: 'student', user: { id: 'u1' } }, { createdBy: 'u1' })).toBe(
      false
    );
    expect(canManageQuiz({ role: 'faculty', user: { id: 'u1' } }, { createdBy: 'u1' })).toBe(true);
    expect(canManageQuiz({ role: 'faculty', user: { id: 'u1' } }, { createdBy: 'u2' })).toBe(
      false
    );
  });
});
