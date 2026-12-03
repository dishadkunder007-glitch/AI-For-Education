import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Card from '../../../components/common/Card';
import EmptyState from '../../../components/common/EmptyState';

/**
 * Reusable Recharts bar chart + summary for topic-wise accuracy & mastery.
 */
export function TopicMastery({ topics = [] }) {
  return (
    <Card title="Topic Mastery" subtitle="Weighted moving-average mastery by topic.">
      {!topics.length ? (
        <EmptyState
          title="No topic mastery yet"
          description="Complete quizzes to build topic-level mastery."
        />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topics}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="topic" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="masteryScore" fill="#4f46e5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

export default TopicMastery;
