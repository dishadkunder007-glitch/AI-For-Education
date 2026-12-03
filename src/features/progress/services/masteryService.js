/**
 * Modular topic mastery & weak-topic recommendation calculations.
 */

export const WEAK_TOPIC_THRESHOLD = 60;

/**
 * Simple percentage helper for single-session accuracy.
 */
export function calculateTopicMastery(correctCount = 0, totalCount = 0) {
  if (totalCount <= 0) return 0;
  return Math.round((correctCount / totalCount) * 100);
}

/**
 * Weighted moving average for topic mastery:
 * - First attempt initializes mastery to `latestScore`.
 * - Subsequent attempts: `previousMastery * 0.6 + latestScore * 0.4`.
 */
export function updateTopicMastery(previousMastery, latestScore, attemptsCount = 0) {
  const safeLatest = Math.min(100, Math.max(0, Number(latestScore) || 0));
  if (
    attemptsCount <= 0 ||
    previousMastery === null ||
    previousMastery === undefined ||
    Number.isNaN(Number(previousMastery))
  ) {
    return Math.round(safeLatest * 10) / 10;
  }

  const weighted = Number(previousMastery) * 0.6 + safeLatest * 0.4;
  return Math.round(weighted * 10) / 10;
}

/**
 * Flags topics below the weak-topic threshold (default < 60%).
 */
export function isWeakTopic(masteryScore, threshold = WEAK_TOPIC_THRESHOLD) {
  return Number(masteryScore) < threshold;
}

export function identifyWeakTopics(topicProgressList = [], threshold = WEAK_TOPIC_THRESHOLD) {
  return topicProgressList
    .filter((item) => isWeakTopic(item.masteryScore, threshold))
    .sort((a, b) => a.masteryScore - b.masteryScore);
}

/**
 * Recommends up to `limit` (default 3) next topics to revise based on weak-topic data
 * and optional prerequisite order (earlier prerequisites prioritized first).
 */
export function recommendNextTopics(
  topicProgressList = [],
  prerequisiteOrder = [],
  limit = 3,
  threshold = WEAK_TOPIC_THRESHOLD
) {
  const weak = identifyWeakTopics(topicProgressList, threshold);
  if (!weak.length) return [];

  const orderMap = new Map(prerequisiteOrder.map((topic, idx) => [topic, idx]));

  const sorted = [...weak].sort((a, b) => {
    const aOrder = orderMap.has(a.topic) ? orderMap.get(a.topic) : Number.MAX_SAFE_INTEGER;
    const bOrder = orderMap.has(b.topic) ? orderMap.get(b.topic) : Number.MAX_SAFE_INTEGER;
    if (aOrder !== bOrder) return aOrder - bOrder;
    return a.masteryScore - b.masteryScore;
  });

  return sorted.slice(0, limit);
}
