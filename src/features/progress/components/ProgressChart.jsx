import React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Card from '../../../components/common/Card';
import EmptyState from '../../../components/common/EmptyState';

/**
 * Reusable Recharts line chart for score trends.
 */
export function ProgressChart({ data = [], title = 'Score Trend' }) {
  return (
    <Card title={title} subtitle="Assessment performance over recent sessions.">
      {!data.length ? (
        <EmptyState
          title="No progress data yet"
          description="Charts will populate once assessment attempts are recorded."
        />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="score"
                stroke="#4f46e5"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

export default ProgressChart;
