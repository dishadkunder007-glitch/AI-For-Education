import supabase, { isSupabaseConfigured } from '../../../config/supabaseClient';
import { clearPendingAttempts, getPendingAttempts } from './localStorageService';

/**
 * Synchronizes locally queued practice attempts when connectivity returns.
 * Uses Member 3's trusted `submit_quiz_attempt` RPC when Supabase is configured,
 * or a provided `submitFn` (for testing/integration). Never trusts client scores.
 */
export async function syncPendingAttempts(submitFn) {
  const pending = getPendingAttempts();
  if (!pending.length) {
    return { syncedCount: 0, remainingCount: 0, dataSource: 'none' };
  }

  if (typeof submitFn === 'function') {
    await submitFn(pending);
    clearPendingAttempts();
    return { syncedCount: pending.length, remainingCount: 0, dataSource: 'custom' };
  }

  if (isSupabaseConfigured && supabase) {
    for (const attempt of pending) {
      const { error } = await supabase.rpc('submit_quiz_attempt', {
        p_attempt_id: attempt.attemptId || null,
        p_answers: attempt.answers || [],
      });
      if (error) throw error;
    }
    clearPendingAttempts();
    return { syncedCount: pending.length, remainingCount: 0, dataSource: 'supabase' };
  }

  // Local mock preview sync when Supabase is not configured
  clearPendingAttempts();
  return { syncedCount: pending.length, remainingCount: 0, dataSource: 'mock' };
}
