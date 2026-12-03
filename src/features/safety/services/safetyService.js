import supabase, { isSupabaseConfigured } from '../../../config/supabaseClient';

export const DEFAULT_SAFETY_SETTINGS = {
  learningLevel: 'Primary',
  dailyStudyLimitMinutes: 60,
  safeContentFilterEnabled: true,
  restrictExternalLinks: true,
};

const mockSafetyStore = new Map();

/**
 * Normalizes snake_case Supabase columns and camelCase JS fields into a consistent shape.
 */
export function normalizeSafetySettings(raw) {
  if (!raw) return { ...DEFAULT_SAFETY_SETTINGS };

  return {
    learningLevel: raw.learningLevel ?? raw.learning_level ?? DEFAULT_SAFETY_SETTINGS.learningLevel,
    dailyStudyLimitMinutes:
      Number(raw.dailyStudyLimitMinutes ?? raw.daily_study_limit_minutes) ||
      DEFAULT_SAFETY_SETTINGS.dailyStudyLimitMinutes,
    safeContentFilterEnabled:
      (raw.safeContentFilterEnabled ?? raw.safe_content_filter_enabled) !== false,
    restrictExternalLinks:
      (raw.restrictExternalLinks ?? raw.restrict_external_links) !== false,
  };
}

export function setMockSafetySettings(studentId, settings) {
  const key = studentId || 'default';
  const normalized = normalizeSafetySettings(settings);
  mockSafetyStore.set(key, normalized);
  return normalized;
}

export function clearMockSafetyStore() {
  mockSafetyStore.clear();
}

/**
 * Fetches safety settings from Member 3's Supabase layer when configured,
 * or returns clearly labeled normalized mock settings from the shared mock store.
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
      settings: normalizeSafetySettings(data),
    };
  }

  const key = studentId || 'default';
  const stored = mockSafetyStore.get(key) || mockSafetyStore.get('default');
  return {
    dataSource: 'mock',
    settings: stored ? { ...stored } : { ...DEFAULT_SAFETY_SETTINGS },
  };
}
