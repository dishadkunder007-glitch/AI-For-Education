import supabase, { isSupabaseConfigured } from '../../../config/supabaseClient';

const DEFAULT_SAFETY_SETTINGS = {
  learningLevel: 'Primary',
  dailyStudyLimitMinutes: 60,
  safeContentFilterEnabled: true,
  restrictExternalLinks: true,
};

/**
 * Fetches safety settings from Member 3's Supabase layer when configured,
 * or returns clearly labeled default mock settings for local preview.
 */
export async function getSafetySettings(studentId) {
  if (isSupabaseConfigured && supabase && studentId) {
    const { data, error } = await supabase
      .from('parental_controls')
      .select('*')
      .eq('student_id', studentId)
      .maybeSingle();
    if (error) throw error;
    return {
      dataSource: 'supabase',
      settings: data || DEFAULT_SAFETY_SETTINGS,
    };
  }

  return {
    dataSource: 'mock',
    settings: DEFAULT_SAFETY_SETTINGS,
  };
}
