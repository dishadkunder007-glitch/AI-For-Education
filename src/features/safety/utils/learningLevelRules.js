/**
 * Age-appropriate learning level and safety rule helpers aligned with ANVIKSHYA (Nursery to PUC).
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

/**
 * Checks whether an item's learning level matches the student's assigned level.
 */
export function isLevelAllowed(itemLevel, assignedLevel) {
  if (!assignedLevel || !isValidLearningLevel(assignedLevel)) return true;
  return itemLevel === assignedLevel;
}

/**
 * Filters quizzes or resources to the student's assigned learning level.
 */
export function filterByLearningLevel(items = [], assignedLevel) {
  if (!assignedLevel || !isValidLearningLevel(assignedLevel)) return items;
  return items.filter((item) => isLevelAllowed(item.learningLevel ?? item.learning_level, assignedLevel));
}

/**
 * Checks if a resource URL is an external HTTP(S) link.
 */
export function isExternalUrl(url) {
  if (typeof url !== 'string') return false;
  return /^https?:\/\//i.test(url.trim());
}

/**
 * Applies safety settings (learning level + external link restriction) to resources.
 */
export function filterResourcesBySafety(resources = [], settings = {}) {
  const levelFiltered = settings?.learningLevel
    ? filterByLearningLevel(resources, settings.learningLevel)
    : resources;

  if (!settings?.restrictExternalLinks) {
    return levelFiltered;
  }

  return levelFiltered.filter((res) => !isExternalUrl(res.downloadUrl ?? res.download_url));
}

/**
 * Builds the safety context forwarded to Member 1's AI adapter.
 * Defaults `safeContentFilterEnabled` to `true` when unavailable.
 */
export function getSafetyAiContext(settings = {}, fallbackLevel = 'Primary') {
  return {
    learningLevel: settings?.learningLevel || fallbackLevel,
    safeContentFilterEnabled: settings?.safeContentFilterEnabled !== false,
  };
}
