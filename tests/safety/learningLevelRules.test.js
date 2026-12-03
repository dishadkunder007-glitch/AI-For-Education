import { beforeEach, describe, expect, it } from 'vitest';
import {
  filterByLearningLevel,
  filterResourcesBySafety,
  getRecommendedDailyLimit,
  getSafetyAiContext,
  isLevelAllowed,
  isValidLearningLevel,
  LEARNING_LEVELS,
} from '../../src/features/safety/utils/learningLevelRules';
import {
  clearMockSafetyStore,
  getSafetySettings,
  normalizeSafetySettings,
} from '../../src/features/safety/services/safetyService';
import { updateParentSettings } from '../../src/features/safety/services/parentService';
import {
  isValidOfflineAttemptPayload,
  isValidQuizPayload,
  isValidSafetySettingsPayload,
} from '../../src/features/integration/utils/dataValidators';

describe('learningLevelRules, safety store & dataValidators', () => {
  beforeEach(() => {
    clearMockSafetyStore();
  });

  it('validates ANVIKSHYA learning levels from Nursery to PUC', () => {
    expect(LEARNING_LEVELS).toEqual(['Nursery', 'Primary', 'Middle', 'High School', 'PUC']);
    expect(isValidLearningLevel('Nursery')).toBe(true);
    expect(isValidLearningLevel('PUC')).toBe(true);
    expect(isValidLearningLevel('University')).toBe(false);
    expect(getRecommendedDailyLimit('Nursery')).toBe(30);
  });

  it('filters quizzes and resources by learning level and external link restriction', () => {
    expect(isLevelAllowed('Primary', 'Primary')).toBe(true);
    expect(isLevelAllowed('PUC', 'Primary')).toBe(false);

    const items = [
      { id: '1', learningLevel: 'Primary', downloadUrl: '/docs/a.pdf' },
      { id: '2', learningLevel: 'Primary', downloadUrl: 'https://external.example.com/b.pdf' },
      { id: '3', learningLevel: 'High School', downloadUrl: '/docs/c.pdf' },
    ];

    expect(filterByLearningLevel(items, 'Primary').map((i) => i.id)).toEqual(['1', '2']);
    expect(
      filterResourcesBySafety(items, { learningLevel: 'Primary', restrictExternalLinks: true }).map(
        (i) => i.id
      )
    ).toEqual(['1']);
    expect(
      filterResourcesBySafety(items, { learningLevel: 'Primary', restrictExternalLinks: false }).map(
        (i) => i.id
      )
    ).toEqual(['1', '2']);
  });

  it('normalizes snake_case and camelCase settings and defaults safeContentFilterEnabled to true', async () => {
    const normalized = normalizeSafetySettings({
      learning_level: 'Middle',
      daily_study_limit_minutes: 90,
      restrict_external_links: false,
    });
    expect(normalized).toEqual({
      learningLevel: 'Middle',
      dailyStudyLimitMinutes: 90,
      safeContentFilterEnabled: true,
      restrictExternalLinks: false,
    });

    expect(getSafetyAiContext({}, 'High School')).toEqual({
      learningLevel: 'High School',
      safeContentFilterEnabled: true,
    });

    await updateParentSettings('student-1', {
      learningLevel: 'Nursery',
      dailyStudyLimitMinutes: 30,
      safeContentFilterEnabled: true,
      restrictExternalLinks: true,
    });
    const fetched = await getSafetySettings('student-1');
    expect(fetched.settings.learningLevel).toBe('Nursery');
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
