/**
 * Age-appropriate learning level rules aligned with ANVIKSHYA (Nursery to PUC).
 */

export const LEARNING_LEVELS = ['Nursery', 'Primary', 'Middle', 'High School', 'PUC'];

export const RECOMMENDED_DAILY_LIMITS = {
  Nursery: 30,
  Primary: 60,
  Middle: 90,
  'High School': 120,
  PUC: 150,
};

export function isValidLearningLevel(level) {
  return LEARNING_LEVELS.includes(level);
}

export function getRecommendedDailyLimit(level) {
  return RECOMMENDED_DAILY_LIMITS[level] || 60;
}
