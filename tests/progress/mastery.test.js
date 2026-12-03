import { describe, expect, it } from 'vitest';
import {
  calculateTopicMastery,
  identifyWeakTopics,
  recommendNextTopics,
  updateTopicMastery,
} from '../../src/features/progress/services/masteryService';
import {
  aggregateFacultyTopicProgress,
  buildCohortScoreTrend,
  fetchFacultyAnalytics,
} from '../../src/features/progress/services/progressService';

describe('masteryService & faculty analytics', () => {
  it('calculates single-session topic mastery percentage', () => {
    expect(calculateTopicMastery(3, 4)).toBe(75);
    expect(calculateTopicMastery(0, 0)).toBe(0);
  });

  it('computes weighted moving average (0.6 previous + 0.4 latest)', () => {
    expect(updateTopicMastery(null, 70, 0)).toBe(70);
    expect(updateTopicMastery(70, 90, 1)).toBe(78);
  });

  it('flags topics below 60% as weak and recommends next 3 by prerequisite order', () => {
    const topics = [
      { topic: 'Decimals', subject: 'Math', masteryScore: 45 },
      { topic: 'Fractions', subject: 'Math', masteryScore: 55 },
      { topic: 'Algebra', subject: 'Math', masteryScore: 40 },
      { topic: 'Geometry', subject: 'Math', masteryScore: 58 },
      { topic: 'Numbers', subject: 'Math', masteryScore: 85 },
    ];

    const weak = identifyWeakTopics(topics);
    expect(weak.map((t) => t.topic)).toEqual(['Algebra', 'Decimals', 'Fractions', 'Geometry']);

    const nextThree = recommendNextTopics(topics, ['Fractions', 'Decimals', 'Algebra', 'Geometry'], 3);
    expect(nextThree.map((t) => t.topic)).toEqual(['Fractions', 'Decimals', 'Algebra']);
  });

  it('aggregates faculty topic progress and cohort score trends cleanly', async () => {
    const aggregated = aggregateFacultyTopicProgress([
      { subject: 'Mathematics', topic: 'Fractions', mastery_score: 50, attempts_count: 2 },
      { subject: 'Mathematics', topic: 'Fractions', mastery_score: 70, attempts_count: 3 },
    ]);
    expect(aggregated).toEqual([
      {
        id: 'Mathematics::Fractions',
        subject: 'Mathematics',
        topic: 'Fractions',
        masteryScore: 60,
        attemptsCount: 5,
      },
    ]);

    expect(buildCohortScoreTrend([])).toEqual([]);
    const trend = buildCohortScoreTrend([
      { percentage: 60, submitted_at: '2026-12-01T10:00:00Z' },
      { percentage: 80, submitted_at: '2026-12-01T12:00:00Z' },
    ]);
    expect(trend).toHaveLength(1);
    expect(trend[0].score).toBe(70);

    const mockRes = await fetchFacultyAnalytics();
    expect(mockRes.dataSource).toBe('mock');
    expect(mockRes.topics.length).toBeGreaterThan(0);
  });
});
