import { describe, expect, it } from 'vitest';
import {
  getRecommendedDailyLimit,
  isValidLearningLevel,
  LEARNING_LEVELS,
} from '../../src/features/safety/utils/learningLevelRules';
import {
  isValidOfflineAttemptPayload,
  isValidQuizPayload,
  isValidSafetySettingsPayload,
} from '../../src/features/integration/utils/dataValidators';

describe('learningLevelRules & dataValidators', () => {
  it('validates ANVIKSHYA learning levels from Nursery to PUC', () => {
    expect(LEARNING_LEVELS).toEqual(['Nursery', 'Primary', 'Middle', 'High School', 'PUC']);
    expect(isValidLearningLevel('Nursery')).toBe(true);
    expect(isValidLearningLevel('PUC')).toBe(true);
    expect(isValidLearningLevel('University')).toBe(false);
    expect(getRecommendedDailyLimit('Nursery')).toBe(30);
  });

  it('validates quiz, offline attempt, and safety settings payloads', () => {
    expect(isValidQuizPayload({ title: 'Fractions', learningLevel: 'Primary' })).toBe(true);
    expect(isValidQuizPayload({ title: '', learningLevel: 'Primary' })).toBe(false);
    expect(isValidOfflineAttemptPayload({ quizId: 'q1', answers: [] })).toBe(true);
    expect(
      isValidSafetySettingsPayload({ learningLevel: 'Middle', dailyStudyLimitMinutes: 90 })
    ).toBe(true);
  });
});
