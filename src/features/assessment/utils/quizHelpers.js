/**
 * Shared constants, validation, and sanitization helpers for Assessment modules.
 */

export const LEARNING_LEVELS = ['Nursery', 'Primary', 'Middle', 'High School', 'PUC'];

export const QUIZ_MODES = {
  STANDARD: 'standard',
  RAPID_FIRE: 'rapid_fire',
};

export const ASSESSMENT_TYPES = {
  PRACTICE: 'practice',
  FORMAL: 'formal',
};

export const QUIZ_STATUSES = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
};

export const RAPID_FIRE_DEFAULT_SECONDS = 12;

/**
 * Formats seconds into mm:ss.
 */
export function formatDuration(seconds = 0) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/**
 * Strips answer keys from questions when serving a formal assessment to a student
 * prior to submission. Server-side RLS/views must also enforce this.
 */
export function stripAnswerKeysForStudent(quiz) {
  if (!quiz) return null;
  if (quiz.assessmentType !== ASSESSMENT_TYPES.FORMAL) {
    return quiz;
  }

  return {
    ...quiz,
    questions: (quiz.questions || []).map(({ correctOptionId, ...safeQuestion }) => safeQuestion),
  };
}

/**
 * Validates the question payload returned by Member 1's AI service contract.
 * Returns { valid: boolean, errors: string[], questions: Array }.
 */
export function validateAiQuestionsResponse(payload) {
  const errors = [];
  if (!payload || !Array.isArray(payload.questions) || payload.questions.length === 0) {
    return { valid: false, errors: ['AI response must include a non-empty questions array.'], questions: [] };
  }

  const normalized = [];
  payload.questions.forEach((item, index) => {
    const label = `Question ${index + 1}`;
    if (!item || typeof item.prompt !== 'string' || !item.prompt.trim()) {
      errors.push(`${label}: missing prompt.`);
      return;
    }
    if (!Array.isArray(item.options) || item.options.length < 2) {
      errors.push(`${label}: must have at least 2 options.`);
      return;
    }
    const optionIds = new Set(item.options.map((o) => o?.id).filter(Boolean));
    if (!item.correctOptionId || !optionIds.has(item.correctOptionId)) {
      errors.push(`${label}: correctOptionId must match one of the option IDs.`);
      return;
    }

    normalized.push({
      id: item.id || `ai-q-${Date.now()}-${index}`,
      prompt: item.prompt.trim(),
      options: item.options.map((opt, optIdx) => ({
        id: String(opt.id || String.fromCharCode(97 + optIdx)),
        text: String(opt.text || '').trim(),
      })),
      correctOptionId: String(item.correctOptionId),
      explanation: typeof item.explanation === 'string' ? item.explanation.trim() : '',
      conceptTag: typeof item.conceptTag === 'string' ? item.conceptTag.trim() : '',
      orderIndex: index,
      points: Number(item.points) > 0 ? Number(item.points) : 1,
      isAiGenerated: true,
    });
  });

  return {
    valid: errors.length === 0 && normalized.length > 0,
    errors,
    questions: normalized,
  };
}

/**
 * Modular UI-level role check helper.
 * NOTE: Never rely on UI checks alone for security; Supabase RLS enforces authorization.
 */
export function canManageQuiz(auth, quiz) {
  if (!auth || auth.role !== 'faculty') return false;
  if (!quiz || !quiz.createdBy || !auth.user?.id) return true;
  return quiz.createdBy === auth.user.id;
}
