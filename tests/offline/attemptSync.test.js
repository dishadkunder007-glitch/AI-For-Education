import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DownloadButton from '../../src/features/offline-resources/components/DownloadButton';
import OfflineLibrary from '../../src/features/offline-resources/pages/OfflineLibrary';
import * as attemptSyncService from '../../src/features/offline-resources/services/attemptSyncService';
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
    vi.restoreAllMocks();
  });

  it('passes p_client_attempt_id and removes synced attempts on success', async () => {
    savePendingAttempt({
      quizId: 'quiz-1',
      answers: [{ question_id: 'q1', selected_option_id: 'a' }],
    });
    const [saved] = getPendingAttempts();
    expect(saved.clientAttemptId).toBeTruthy();

    const submitMock = vi.fn().mockResolvedValue(true);
    const result = await attemptSyncService.syncPendingAttempts(submitMock);

    expect(submitMock).toHaveBeenCalledTimes(1);
    expect(submitMock.mock.calls[0][0]).toEqual({
      p_attempt_id: null,
      p_client_attempt_id: saved.clientAttemptId,
      p_answers: [{ question_id: 'q1', selected_option_id: 'a' }],
    });
    expect(result).toEqual({
      syncedCount: 1,
      failedCount: 0,
      remainingCount: 0,
      errors: [],
      dataSource: 'custom',
    });
    expect(getPendingAttempts()).toHaveLength(0);
  });

  it('handles partial batch failure and preserves clientAttemptId across retries', async () => {
    savePendingAttempt({
      clientAttemptId: 'idem-1',
      quizId: 'quiz-1',
      answers: [{ question_id: 'q1', selected_option_id: 'a' }],
    });
    savePendingAttempt({
      clientAttemptId: 'idem-2',
      quizId: 'quiz-2',
      answers: [{ question_id: 'q2', selected_option_id: 'b' }],
    });

    const submitMock = vi
      .fn()
      .mockResolvedValueOnce(true)
      .mockRejectedValueOnce(new Error('Network lost'));

    const firstPass = await attemptSyncService.syncPendingAttempts(submitMock);
    expect(firstPass.syncedCount).toBe(1);
    expect(firstPass.failedCount).toBe(1);
    expect(firstPass.remainingCount).toBe(1);
    expect(firstPass.errors[0].clientAttemptId).toBe('idem-2');

    const remaining = getPendingAttempts();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].clientAttemptId).toBe('idem-2');

    const retryMock = vi.fn().mockResolvedValueOnce(true);
    const secondPass = await attemptSyncService.syncPendingAttempts(retryMock);
    expect(retryMock.mock.calls[0][0].p_client_attempt_id).toBe('idem-2');
    expect(secondPass.syncedCount).toBe(1);
    expect(secondPass.remainingCount).toBe(0);
  });

  it('tracks downloaded resource IDs without storing binary PDFs', () => {
    expect(getDownloadedResourceIds()).toEqual([]);
    markResourceDownloaded('res-1');
    markResourceDownloaded('res-1');
    expect(getDownloadedResourceIds()).toEqual(['res-1']);
  });
});

describe('DownloadButton verification', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('marks downloaded only when HTTP response and Blob succeed', async () => {
    const onDownloadStart = vi.fn();
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(['%PDF-1.4'], { type: 'application/pdf' })),
    });
    URL.createObjectURL = vi.fn().mockReturnValue('blob:mock');
    URL.revokeObjectURL = vi.fn();

    render(
      React.createElement(DownloadButton, {
        fileUrl: '/docs/sample-fractions.pdf',
        fileName: 'sample-fractions.pdf',
        onDownloadStart,
      })
    );

    fireEvent.click(screen.getByRole('button', { name: /download pdf/i }));
    await waitFor(() => expect(onDownloadStart).toHaveBeenCalledTimes(1));
  });

  it('does not mark downloaded and shows error when HTTP response fails', async () => {
    const onDownloadStart = vi.fn();
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
    });

    render(
      React.createElement(DownloadButton, {
        fileUrl: '/docs/missing.pdf',
        fileName: 'missing.pdf',
        onDownloadStart,
      })
    );

    fireEvent.click(screen.getByRole('button', { name: /download pdf/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/404/i);
    expect(onDownloadStart).not.toHaveBeenCalled();
  });
});

describe('OfflineLibrary auto-sync and duplicate prevention', () => {
  beforeEach(() => {
    clearPendingAttempts();
    vi.restoreAllMocks();
  });

  it('auto-syncs on online transition and prevents duplicate concurrent syncs', async () => {
    savePendingAttempt({ clientAttemptId: 'auto-1', quizId: 'quiz-1', answers: [] });
    let resolveSync;
    const syncSpy = vi.spyOn(attemptSyncService, 'syncPendingAttempts').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSync = resolve;
        })
    );

    Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: false });
    render(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(OfflineLibrary)
      )
    );

    await screen.findByRole('heading', { name: /offline resource library/i });
    expect(syncSpy).not.toHaveBeenCalled();

    Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: true });
    fireEvent(window, new Event('online'));
    await waitFor(() => expect(syncSpy).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: /syncing/i }));
    expect(syncSpy).toHaveBeenCalledTimes(1);

    resolveSync({ syncedCount: 1, failedCount: 0, remainingCount: 0, errors: [], dataSource: 'mock' });
  });
});
