/**
 * Objective grading preview & practice feedback helpers.
 *
 * IMPORTANT:
 * - Client-side grading is ONLY for local mock/demo previews and practice feedback.
 * - Live assessments MUST be graded authoritatively on the server via Member 3's
 *   `submit_quiz_attempt` PostgreSQL RPC.
 */

/**
 * Computes objective score breakdown for a question list and selected answers map.
 * Supports both `correctOptionId` and legacy `correctOption` property names.
 */
export function calculateQuizScore(questions = [], answers = {}) {
  const total = questions.length;
  if (total === 0) {
    return { score: 0, total: 0, maxPoints: 0, earnedPoints: 0, percentage: 0, breakdown: [] };
  }

  let correctCount = 0;
  let maxPoints = 0;
  let earnedPoints = 0;

  const breakdown = questions.map((q) => {
    const points = Number(q.points) > 0 ? Number(q.points) : 1;
    const expected = q.correctOptionId ?? q.correctOption;
    const selected = answers[q.id] ?? null;
    const isCorrect = selected !== null && expected !== undefined && selected === expected;

    maxPoints += points;
    if (isCorrect) {
      correctCount += 1;
      earnedPoints += points;
    }

    return {
      questionId: q.id,
      selectedOptionId: selected,
      correctOptionId: expected,
      isCorrect,
      pointsEarned: isCorrect ? points : 0,
      pointsPossible: points,
    };
  });

  return {
    score: correctCount,
    total,
    earnedPoints,
    maxPoints,
    percentage: Math.round((correctCount / total) * 100),
    breakdown,
  };
}

/**
 * Resolves a short explanation for an incorrect practice-quiz answer.
 * Calls Member 1's `aiAdapter.explainAnswer` when available, otherwise falls back
 * safely to the question's own explanation or concept tag.
 */
export async function getPracticeFeedback({
  question,
  selectedOptionId,
  learningLevel,
  safeContentFilterEnabled = true,
  aiAdapter,
}) {
  if (!question) {
    return { explanation: 'Review the core concept for this question.', source: 'fallback' };
  }

  const selectedText =
    question.options?.find((o) => o.id === selectedOptionId)?.text || 'No answer selected';
  const correctText =
    question.options?.find((o) => o.id === question.correctOptionId)?.text || '';

  if (typeof aiAdapter?.explainAnswer === 'function') {
    try {
      const response = await aiAdapter.explainAnswer({
        questionPrompt: question.prompt,
        selectedOptionText: selectedText,
        correctOptionText: correctText,
        learningLevel,
        safeContentFilterEnabled: safeContentFilterEnabled !== false,
        conceptTag: question.conceptTag || '',
      });

      if (response && typeof response.explanation === 'string' && response.explanation.trim()) {
        return { explanation: response.explanation.trim(), source: 'ai' };
      }
    } catch {
      // Fall through safely when AI service is unavailable
    }
  }

  if (question.explanation) {
    return { explanation: question.explanation, source: 'quiz_content' };
  }

  if (question.conceptTag) {
    return {
      explanation: `Review the concept "${question.conceptTag}". Correct answer: ${correctText || 'see review'}.`,
      source: 'fallback',
    };
  }

  return {
    explanation: correctText
      ? `The correct answer is "${correctText}". Review this topic and try again.`
      : 'Review this concept and try another practice question.',
    source: 'fallback',
  };
}
