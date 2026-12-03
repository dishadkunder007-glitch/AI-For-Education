import supabase, { isSupabaseConfigured } from '../../../config/supabaseClient';

/**
 * Updates parental control settings via Member 3's Supabase layer when configured,
 * or returns a clearly labeled mock update for local preview.
 */
export async function updateParentSettings(studentId, settings) {
  if (isSupabaseConfigured && supabase && studentId) {
    const { data, error } = await supabase
      .from('parental_controls')
      .upsert({
        student_id: studentId,
        learning_level: settings.learningLevel,
        daily_study_limit_minutes: settings.dailyStudyLimitMinutes,
        safe_content_filter_enabled: settings.safeContentFilterEnabled,
        restrict_external_links: settings.restrictExternalLinks,
      })
      .select()
      .single();
    if (error) throw error;
    return { dataSource: 'supabase', settings: data };
  }

  return {
    dataSource: 'mock',
    settings,
  };
}
