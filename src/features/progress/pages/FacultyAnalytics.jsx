import React, { useEffect, useState } from 'react';
import ErrorMessage from '../../../components/common/ErrorMessage';
import Loading from '../../../components/common/Loading';
import ProgressChart from '../components/ProgressChart';
import TopicMastery from '../components/TopicMastery';
import WeakTopics from '../components/WeakTopics';
import { fetchFacultyAnalytics } from '../services/progressService';

export function FacultyAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchFacultyAnalytics()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load faculty analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <Loading label="Loading class analytics..." />;
  if (error) return <ErrorMessage message={error} />;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Faculty Analytics</h1>
          <p className="mt-1 text-sm text-slate-500">
            Class performance trends and common weak topics across students.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
          {data?.dataSource === 'supabase' ? 'Live Supabase' : 'Mock Preview'}
        </span>
      </header>

      <ProgressChart data={data?.trend || []} title="Class Score Trend" />
      <div className="grid gap-6 lg:grid-cols-2">
        <TopicMastery topics={data?.topics || []} />
        <WeakTopics weakTopics={data?.weakTopics || []} />
      </div>
    </div>
  );
}

export default FacultyAnalytics;
