import React, { useEffect, useState } from 'react';
import Card from '../../../components/common/Card';
import ErrorMessage from '../../../components/common/ErrorMessage';
import Loading from '../../../components/common/Loading';
import Table from '../../../components/common/Table';
import ProgressChart from '../components/ProgressChart';
import TopicMastery from '../components/TopicMastery';
import WeakTopics from '../components/WeakTopics';
import { fetchParentProgress } from '../services/progressService';

export function ParentProgress({ linkedStudentId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchParentProgress(linkedStudentId)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load child progress.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [linkedStudentId]);

  if (loading) return <Loading label="Loading child progress..." />;
  if (error) return <ErrorMessage message={error} />;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Parent Progress View</h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor linked child&apos;s quiz scores, topic mastery, and recommended focus areas.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
          {data?.dataSource === 'supabase' ? 'Live Supabase' : 'Mock Preview'}
        </span>
      </header>

      <ProgressChart data={data?.trend || []} title="Child Score Trend" />
      <div className="grid gap-6 lg:grid-cols-2">
        <TopicMastery topics={data?.topics || []} />
        <WeakTopics
          weakTopics={data?.weakTopics || []}
          recommendedTopics={data?.recommendedTopics || []}
        />
      </div>

      <Card title="Recent Activity" subtitle="Latest completed assessments.">
        <Table
          columns={[
            { key: 'title', label: 'Quiz' },
            { key: 'score', label: 'Score' },
            { key: 'date', label: 'Completed' },
          ]}
          data={data?.recentActivity || []}
          emptyMessage="No recent quiz activity."
        />
      </Card>
    </div>
  );
}

export default ParentProgress;
