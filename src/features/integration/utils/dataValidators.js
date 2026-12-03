import { isValidLearningLevel } from '../../safety/utils/learningLevelRules';

/**
 * Payload validators for cross-team data contracts.
 */

export function isValidQuizPayload(payload) {
  return Boolean(
    payload &&
      typeof payload.title === 'string' &&
      payload.title.trim().length > 0 &&
      (!payload.learningLevel || isValidLearningLevel(payload.learningLevel))
  );
}

export function isValidOfflineAttemptPayload(payload) {
  return Boolean(
    payload &&
      typeof payload.quizId === 'string' &&
      payload.quizId.trim().length > 0 &&
      Array.isArray(payload.answers)
  );
}

export function isValidSafetySettingsPayload(payload) {
  return Boolean(
    payload &&
      isValidLearningLevel(payload.learningLevel) &&
      Number(payload.dailyStudyLimitMinutes) >= 15 &&
      Number(payload.dailyStudyLimitMinutes) <= 360
  );
}
