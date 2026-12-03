import React, { useCallback, useEffect, useRef, useState } from 'react';
import EmptyState from '../../../components/common/EmptyState';
import ErrorMessage from '../../../components/common/ErrorMessage';
import Loading from '../../../components/common/Loading';
import useAuth from '../../../hooks/useAuth';
import useOnlineStatus from '../../../hooks/useOnlineStatus';
import { LEARNING_LEVELS } from '../../assessment/utils/quizHelpers';
import { getSafetySettings } from '../../safety/services/safetyService';
import {
  filterResourcesBySafety,
  isValidLearningLevel,
} from '../../safety/utils/learningLevelRules';
import ConnectionStatus from '../components/ConnectionStatus';
import ResourceCard from '../components/ResourceCard';
import { syncPendingAttempts } from '../services/attemptSyncService';
import {
  getDownloadedResourceIds,
  getPendingAttempts,
  markResourceDownloaded,
} from '../services/localStorageService';
import { fetchDownloadableResources } from '../services/resourceService';

export function OfflineLibrary() {
  const auth = useAuth();
  const isOnline = useOnlineStatus();

  const isAuthenticatedStudent = Boolean(auth?.isAuthenticated && auth?.role === 'student');
  const authLevel = auth?.user?.learningLevel || auth?.learningLevel;

  const [safetySettings, setSafetySettings] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [resources, setResources] = useState([]);
  const [dataSource, setDataSource] = useState('mock');
  const [downloadedIds, setDownloadedIds] = useState(() => getDownloadedResourceIds());
  const [pendingCount, setPendingCount] = useState(() => getPendingAttempts().length);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState('');
  const [error, setError] = useState('');
  const isSyncingRef = useRef(false);

  useEffect(() => {
    let active = true;
    getSafetySettings(auth?.user?.id)
      .then((res) => {
        if (active) setSafetySettings(res.settings);
      })
      .catch(() => {
        // Safe defaults apply when settings fetch fails
      });
    return () => {
      active = false;
    };
  }, [auth?.user?.id]);

  const enforcedLevel =
    isAuthenticatedStudent && isValidLearningLevel(authLevel || safetySettings?.learningLevel)
      ? authLevel || safetySettings?.learningLevel
      : null;

  const effectiveLevelFilter = enforcedLevel || selectedLevel;

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchDownloadableResources({ learningLevel: effectiveLevelFilter })
      .then((res) => {
        if (!active) return;
        const safeResources = filterResourcesBySafety(res.resources, {
          learningLevel: enforcedLevel,
          restrictExternalLinks: safetySettings?.restrictExternalLinks !== false,
        });
        setResources(safeResources);
        setDataSource(res.dataSource);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load resources.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [effectiveLevelFilter, enforcedLevel, safetySettings?.restrictExternalLinks]);

  const handleMarkDownloaded = (id) => {
    setDownloadedIds(markResourceDownloaded(id));
  };

  const handleSync = useCallback(async () => {
    if (isSyncingRef.current || !getPendingAttempts().length) return;
    isSyncingRef.current = true;
    setSyncing(true);
    setError('');
    setSyncNotice('');

    try {
      const res = await syncPendingAttempts();
      setPendingCount(res.remainingCount);
      if (res.failedCount > 0) {
        setError(
          `${res.failedCount} attempt(s) failed to sync and remain queued for retry.`
        );
      } else if (res.syncedCount > 0) {
        setSyncNotice(`Synced ${res.syncedCount} queued practice attempt(s).`);
      }
    } catch (err) {
      setError(err.message || 'Failed to sync practice attempts.');
      setPendingCount(getPendingAttempts().length);
    } finally {
      isSyncingRef.current = false;
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    if (isOnline && pendingCount > 0) {
      handleSync();
    }
  }, [isOnline, pendingCount, handleSync]);

  if (loading) return <Loading label="Loading offline resource library..." />;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Offline Resource Library</h1>
          <p className="mt-1 text-sm text-slate-500">
            Download PDFs and study notes for offline reading, and sync queued practice attempts
            when online.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {enforcedLevel ? (
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              Assigned Level: {enforcedLevel}
            </span>
          ) : (
            <select
              aria-label="Filter resources by learning level"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            >
              <option value="All">All Levels</option>
              {LEARNING_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          )}
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            {dataSource === 'supabase' ? 'Live Supabase' : 'Mock Preview'}
          </span>
        </div>
      </header>

      <ConnectionStatus
        pendingSyncCount={pendingCount}
        onSyncNow={handleSync}
        isSyncing={syncing}
      />

      {syncNotice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {syncNotice}
        </div>
      )}
      {error && <ErrorMessage message={error} />}

      {!resources.length ? (
        <EmptyState
          title="No resources found"
          description="No study resources are available for your current level and safety settings."
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {resources.map((res) => (
            <ResourceCard
              key={res.id}
              title={res.title}
              subject={res.subject}
              learningLevel={res.learningLevel}
              fileType={res.fileType}
              fileSizeLabel={res.fileSizeLabel}
              fileUrl={res.downloadUrl}
              fileName={res.fileName}
              isDownloaded={downloadedIds.includes(res.id)}
              onDownloadStart={() => handleMarkDownloaded(res.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default OfflineLibrary;
