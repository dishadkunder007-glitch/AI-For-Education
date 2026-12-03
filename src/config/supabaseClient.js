import { createClient } from '@supabase/supabase-js';

/**
 * Thin integration layer for Member 3's shared Supabase configuration.
 *
 * IMPORTANT:
 * - Member 3 owns Supabase project setup, authentication, schema, and RLS policies.
 * - Never place service_role keys or private credentials in frontend code.
 * - During team integration, this module can also re-export Member 3's shared client directly.
 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-public-anon-key')
);

let sharedClient = null;

/**
 * Allows Member 3's root app to inject an already-initialized Supabase client.
 */
export function setSharedSupabaseClient(client) {
  sharedClient = client;
}

/**
 * Returns Member 3's shared Supabase client, or initializes a client from
 * public environment variables when running Member 4 modules standalone.
 */
export function getSupabaseClient() {
  if (sharedClient) return sharedClient;
  if (!isSupabaseConfigured) return null;

  sharedClient = createClient(supabaseUrl, supabaseAnonKey);
  return sharedClient;
}

export const supabase = getSupabaseClient();

export default supabase;
