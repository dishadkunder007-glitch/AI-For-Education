import supabase, { isSupabaseConfigured } from '../../../config/supabaseClient';

/**
 * Cross-module integration coordinator for Member 4.
 * Reports connection readiness for Member 3 (Supabase/Auth) and Member 1 (AI).
 */
export function getIntegrationStatus({ supabaseClient = supabase, aiAdapter, auth } = {}) {
  return {
    supabaseConfigured: isSupabaseConfigured || Boolean(supabaseClient),
    aiAdapterConnected: Boolean(
      aiAdapter &&
        typeof aiAdapter.generateQuestions === 'function' &&
        typeof aiAdapter.explainAnswer === 'function'
    ),
    authAuthenticated: Boolean(auth?.isAuthenticated),
  };
}
