import { RAPID_FIRE_DEFAULT_SECONDS } from '../utils/quizHelpers';

/**
 * Rapid-fire UX timer helpers.
 * NOTE: Browser timers are a UX aid only; server-side submission timestamps
 * enforce authoritative deadlines via Member 3's `submit_quiz_attempt` RPC.
 */

export function clampRapidFireSeconds(seconds = RAPID_FIRE_DEFAULT_SECONDS) {
  const num = Number(seconds);
  if (Number.isNaN(num)) return RAPID_FIRE_DEFAULT_SECONDS;
  return Math.min(15, Math.max(10, Math.round(num)));
}

export function getRapidFireQuestionLimit(quiz) {
  if (!quiz) return RAPID_FIRE_DEFAULT_SECONDS;
  return clampRapidFireSeconds(quiz.rapidFireSeconds || RAPID_FIRE_DEFAULT_SECONDS);
}
