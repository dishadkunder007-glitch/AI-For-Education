import supabase, { isSupabaseConfigured } from '../../../config/supabaseClient';

const MOCK_RESOURCES = [
  {
    id: 'res-1',
    title: 'Fractions & Decimals Study Guide',
    subject: 'Mathematics',
    learningLevel: 'Primary',
    fileType: 'PDF',
    fileSizeLabel: '420 KB',
    fileName: 'fractions-decimals-guide.pdf',
    downloadUrl: '/docs/sample-fractions.pdf',
  },
  {
    id: 'res-2',
    title: 'Laws of Motion Summary Notes',
    subject: 'Physics',
    learningLevel: 'High School',
    fileType: 'PDF',
    fileSizeLabel: '580 KB',
    fileName: 'laws-of-motion-notes.pdf',
    downloadUrl: '/docs/sample-motion.pdf',
  },
  {
    id: 'res-3',
    title: 'Alphabet & Phonics Picture Cards',
    subject: 'English',
    learningLevel: 'Nursery',
    fileType: 'PDF',
    fileSizeLabel: '310 KB',
    fileName: 'phonics-cards.pdf',
    downloadUrl: '/docs/sample-phonics.pdf',
  },
];

/**
 * Fetches downloadable PDF/notes metadata from Member 3's Supabase storage/table
 * when configured, or returns clearly labeled mock resources for local preview.
 */
export async function fetchDownloadableResources({ learningLevel } = {}) {
  if (isSupabaseConfigured && supabase) {
    let query = supabase.from('study_resources').select('*');
    if (learningLevel && learningLevel !== 'All') {
      query = query.eq('learning_level', learningLevel);
    }
    const { data, error } = await query;
    if (error) throw error;
    return { dataSource: 'supabase', resources: data || [] };
  }

  const filtered =
    learningLevel && learningLevel !== 'All'
      ? MOCK_RESOURCES.filter((r) => r.learningLevel === learningLevel)
      : MOCK_RESOURCES;

  return { dataSource: 'mock', resources: filtered };
}
