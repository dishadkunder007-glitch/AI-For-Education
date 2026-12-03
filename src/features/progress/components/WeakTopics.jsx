import React from 'react';
import Card from '../../../components/common/Card';
import EmptyState from '../../../components/common/EmptyState';
import { WEAK_TOPIC_THRESHOLD } from '../services/masteryService';

/**
 * Displays weak topics (<60% threshold) and next 3 recommended revision topics.
 */
export function WeakTopics({
  weakTopics = [],
  recommendedTopics = [],
  threshold = WEAK_TOPIC_THRESHOLD,
}) {
  return (
    <Card
      title="Weak Topics & Next Steps"
      subtitle={`Topics below ${threshold}% mastery are flagged for review.`}
    >
      {!weakTopics.length ? (
        <EmptyState
          title="No weak topics detected"
          description={`All tracked topics are currently at or above ${threshold}% mastery.`}
        />
      ) : (
        <div className="space-y-4">
          <ul className="space-y-2">
            {weakTopics.map((item) => (
              <li
                key={item.id || item.topic}
                className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-sm"
              >
                <span className="font-medium text-rose-900">
                  {item.topic} <span className="text-xs text-rose-700">({item.subject})</span>
                </span>
                <span className="font-semibold text-rose-700">{item.masteryScore}%</span>
              </li>
            ))}
          </ul>

          {recommendedTopics.length > 0 && (
            <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-indigo-800">
                Recommended Next 3 Topics to Revise
              </h3>
              <ol className="mt-2 list-inside list-decimal space-y-1 text-sm text-indigo-950">
                {recommendedTopics.map((item) => (
                  <li key={item.id || item.topic}>
                    {item.topic} ({item.masteryScore}%)
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

export default WeakTopics;
