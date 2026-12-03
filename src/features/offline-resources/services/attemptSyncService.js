import supabase, { isSupabaseConfigured } from '../../../config/supabaseClient';
import { getPendingAttempts, removePendingAttempt } from './localStorageService';

/**
 * Synchronizes locally queued practice attempts individually when connectivity returns.
 * - Passes `p_client_attempt_id` for server-side idempotency.
 * - Removes only successfully synchronized attempts from localStorage.
 * - Retains failed attempts with their original `clientAttemptId` for later retry.
 * - Never sends or trusts client-calculated scores.
 */
export async function syncPendingAttempts(submitFn) {
  const pending = getPendingAttempts();
  if (!pending.length) {
    return { syncedCount: 0, failedCount: 0, remainingCount: 0, errors: [], dataSource: 'none' };
  }

  let syncedCount = 0;
  let failedCount = 0;
  const errors = [];
  const dataSource =
    typeof submitFn === 'function'
      ? 'custom'
      : isSupabaseConfigured && supabase
        ? 'supabase'
        : 'mock';

  for (const attempt of pending) {
    const payload = {
      p_attempt_id: attempt.attemptId || null,
      p_client_attempt_id: attempt.clientAttemptId,
      p_answers: attempt.answers || [],
    };

    try {
      if (typeof submitFn === 'function') {
        await submitFn(payload, attempt);
      } else if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.rpc('submit_quiz_attempt', payload);
        if (error) throw error;
      }

      removePendingAttempt(attempt.clientAttemptId);
      syncedCount += 1;
    } catch (err) {
      failedCount += 1;
      errors.push({
        clientAttemptId: attempt.clientAttemptId,
        message: err?.message || 'Synchronization failed.',
      });
    }
  }

  return {
    syncedCount,
    failedCount,
    remainingCount: getPendingAttempts().length,
    errors,
    dataSource,
  };
}
