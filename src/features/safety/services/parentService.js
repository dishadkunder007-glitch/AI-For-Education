import supabase, { isSupabaseConfigured } from '../../../config/supabaseClient';
import { normalizeSafetySettings, setMockSafetySettings } from './safetyService';

/**
 * Updates parental control settings via Member 3's Supabase layer when configured,
 * or updates the shared mock store so student-facing modules reflect changes in local preview.
 */
export async function updateParentSettings(studentId, settings) {
  const normalized = normalizeSafetySettings(settings);

  if (isSupabaseConfigured && supabase && studentId) {
    const { data, error } = await supabase
      .from('parental_controls')
      .upsert({
        student_id: studentId,
        learning_level: normalized.learningLevel,
        daily_study_limit_minutes: normalized.dailyStudyLimitMinutes,
        safe_content_filter_enabled: normalized.safeContentFilterEnabled,
        restrict_external_links: normalized.restrictExternalLinks,
      })
      .select()
      .single();
    if (error) throw error;
    return { dataSource: 'supabase', settings: normalizeSafetySettings(data) };
  }

  const saved = setMockSafetySettings(studentId, normalized);
  return {
    dataSource: 'mock',
    settings: saved,
  };
}
