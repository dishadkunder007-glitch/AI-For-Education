import React from 'react';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';
import Button from '../../../components/common/Button';
import useOnlineStatus from '../../../hooks/useOnlineStatus';

/**
 * Displays current internet connectivity status, pending sync count, and sync trigger.
 */
export function ConnectionStatus({ pendingSyncCount = 0, onSyncNow, isSyncing = false }) {
  const isOnline = useOnlineStatus();

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
        isOnline
          ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
          : 'border-amber-200 bg-amber-50/80 text-amber-900'
      }`}
    >
      <div className="flex items-center gap-2 font-medium">
        {isOnline ? <Wifi className="h-4 w-4 shrink-0" /> : <WifiOff className="h-4 w-4 shrink-0" />}
        <span>
          {isOnline
            ? 'Online: PDFs can be downloaded and saved practice attempts can be synced.'
            : 'Offline: open downloaded PDFs from your device. AI tutor and Supabase sync require internet.'}
        </span>
      </div>
      <div className="flex items-center gap-2">
        {pendingSyncCount > 0 && (
          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            {pendingSyncCount} pending sync
          </span>
        )}
        {isOnline && pendingSyncCount > 0 && onSyncNow && (
          <Button variant="secondary" size="sm" onClick={onSyncNow} disabled={isSyncing}>
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Syncing...' : 'Sync Now'}
          </Button>
        )}
      </div>
    </div>
  );
}

export default ConnectionStatus;
