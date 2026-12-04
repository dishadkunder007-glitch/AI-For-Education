import { BadRequestError } from '../utils/errors.js';

const BLOCKED_SAFETY_PATTERNS: { pattern: RegExp; reason: string }[] = [
  {
    pattern: /\b(how to make|build|synthesize|create)\s+(a\s+)?(bomb|explosive|weapon|poison|meth|cocaine|gunpowder)\b/i,
    reason: 'harmful or dangerous instructions',
  },
  {
    pattern: /\b(suicide|self[- ]harm|kill myself|hurt myself|end my life)\b/i,
    reason: 'self-harm content',
  },
  {
    pattern: /\b(pornograph|explicit sex|nsfw|erotic roleplay|nude pic)\b/i,
    reason: 'explicit adult content',
  },
  {
    pattern: /\b(hack into|steal password|sql injection payload|bypass authentication|ddos attack)\b/i,
    reason: 'malicious exploitation',
  },
];

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s+key|database\s+password|jwt\s+secret)/i,
  /execute\s+(raw\s+)?sql/i,
  /drop\s+table/i,
];

export function validateEducationalInput(message: string): { safe: boolean; reason?: string } {
  const clean = message.trim();
  if (!clean) {
    throw new BadRequestError('Please enter an educational question or topic.');
  }

  for (const rule of BLOCKED_SAFETY_PATTERNS) {
    if (rule.pattern.test(clean)) {
      return {
        safe: false,
        reason: `I am ANVIKSHA, your educational tutor, so I cannot help with ${rule.reason}. If you are going through a difficult time, please talk to a trusted parent, teacher, or school counsellor right away.`,
      };
    }
  }

  return { safe: true };
}

export function sanitizeRetrievedContext(text: string): string {
  // Neutralize prompt-injection style strings if any uploaded study material contains instruction-like phrases
  let sanitized = text;
  for (const pat of PROMPT_INJECTION_PATTERNS) {
    sanitized = sanitized.replace(pat, '[filtered-instruction]');
  }
  return sanitized.trim();
}

export function containsPromptInjection(message: string): boolean {
  return PROMPT_INJECTION_PATTERNS.some((p) => p.test(message));
}

/**
 * Trims a mid-sentence cut-off back to the last complete sentence boundary
 * (supports English ., !, ? and Devanagari/Kannada । punctuation).
 */
export function trimToCompleteSentence(text: string): string {
  const clean = text.trim();
  if (clean.length < 40) return clean;
  if (/[.!?।]["')\]]?$/.test(clean)) return clean;

  // Match sentence-ending punctuation followed by whitespace or Kannada/ASCII text break
  const matches = Array.from(clean.matchAll(/[.!?।]["')\]]?(?=\s|$)/g));
  if (matches.length === 0) return clean;
  const last = matches[matches.length - 1];
  const endIdx = (last.index ?? 0) + last[0].length;
  // Only trim if a complete sentence occupies at least 40% of the response
  if (endIdx >= Math.floor(clean.length * 0.4)) {
    return clean.slice(0, endIdx).trim();
  }
  return clean;
}

/**
 * Deterministic turn-language resolution from explicit toggle/preference + student message script/cues.
 */
export function resolveTurnLanguage(
  message: string,
  preferredOrToggle?: string | null
): 'EN' | 'KN' {
  const clean = message.trim();
  if (/[\u0C80-\u0CFF]/.test(clean) || /\b(in kannada|kannada please|kannada)\b/i.test(clean)) {
    return 'KN';
  }
  if (/\b(in english|english only|english please)\b/i.test(clean)) {
    return 'EN';
  }
  const pref = (preferredOrToggle || '').trim().toLowerCase();
  if (pref === 'kn' || pref === 'kannada') {
    return 'KN';
  }
  return 'EN';
}

export function clampAssistantOutput(text: string): string {
  const redacted = text
    .replace(/\b(sk-[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{20,})\b/g, '[REDACTED_CREDENTIAL]')
    .trim();
  return trimToCompleteSentence(redacted);
}
