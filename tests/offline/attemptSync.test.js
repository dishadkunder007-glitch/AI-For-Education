import { beforeEach, describe, expect, it, vi } from 'vitest';
import { syncPendingAttempts } from '../../src/features/offline-resources/services/attemptSyncService';
import {
  clearPendingAttempts,
  getDownloadedResourceIds,
  getPendingAttempts,
  markResourceDownloaded,
  savePendingAttempt,
} from '../../src/features/offline-resources/services/localStorageService';

describe('attemptSyncService & localStorageService', () => {
  beforeEach(() => {
    clearPendingAttempts();
    window.localStorage.clear();
  });

  it('syncs queued attempts and clears localStorage on success', async () => {
    savePendingAttempt({ quizId: 'quiz-1', answers: [{ question_id: 'q1', selected_option_id: 'a' }] });
    expect(getPendingAttempts()).toHaveLength(1);

    const submitMock = vi.fn().mockResolvedValue(true);
    const result = await syncPendingAttempts(submitMock);

    expect(submitMock).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ syncedCount: 1, remainingCount: 0, dataSource: 'custom' });
    expect(getPendingAttempts()).toHaveLength(0);
  });

  it('tracks downloaded resource IDs without storing binary PDFs', () => {
    expect(getDownloadedResourceIds()).toEqual([]);
    markResourceDownloaded('res-1');
    markResourceDownloaded('res-1');
    expect(getDownloadedResourceIds()).toEqual(['res-1']);
  });
});
