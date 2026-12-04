export type SupportedTutorLanguage = 'English' | 'Kannada';

export interface TutorLanguageResolution {
  language: SupportedTutorLanguage;
  speechLocale: 'en-IN' | 'kn-IN';
  fallbackApplied: boolean;
  requestedLanguage: string | null;
}

export interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

export interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

/**
 * Resolves student/requested language cleanly to English or Kannada,
 * falling back to English without errors for unsupported languages.
 */
export function resolveTutorLanguage(preferredLanguage?: string | null): TutorLanguageResolution {
  const raw = (preferredLanguage || '').trim();
  if (!raw) {
    return {
      language: 'English',
      speechLocale: 'en-IN',
      fallbackApplied: false,
      requestedLanguage: null,
    };
  }

  const normalized = raw.toLowerCase();
  if (normalized === 'english' || normalized === 'en' || normalized === 'en-in' || normalized === 'en-us') {
    return {
      language: 'English',
      speechLocale: 'en-IN',
      fallbackApplied: false,
      requestedLanguage: null,
    };
  }

  if (
    normalized === 'kannada' ||
    normalized === 'kn' ||
    normalized === 'kn-in' ||
    raw.includes('ಕನ್ನಡ')
  ) {
    return {
      language: 'Kannada',
      speechLocale: 'kn-IN',
      fallbackApplied: false,
      requestedLanguage: null,
    };
  }

  return {
    language: 'English',
    speechLocale: 'en-IN',
    fallbackApplied: true,
    requestedLanguage: raw,
  };
}

export function getSpeechLocaleForLanguage(language: SupportedTutorLanguage): 'en-IN' | 'kn-IN' {
  return language === 'Kannada' ? 'kn-IN' : 'en-IN';
}

export function getBrowserSpeechRecognitionCtor(
  win: Record<string, unknown> | undefined = typeof window !== 'undefined'
    ? (window as unknown as Record<string, unknown>)
    : undefined
): SpeechRecognitionCtor | null {
  if (!win) return null;
  const ctor = (win.SpeechRecognition || win.webkitSpeechRecognition) as SpeechRecognitionCtor | undefined;
  return typeof ctor === 'function' ? ctor : null;
}

export function isSpeechSynthesisAvailable(
  win: Record<string, unknown> | undefined = typeof window !== 'undefined'
    ? (window as unknown as Record<string, unknown>)
    : undefined
): boolean {
  return Boolean(win && 'speechSynthesis' in win && win.speechSynthesis);
}

export function mapVoiceRecognitionError(
  errorCode: string,
  language: SupportedTutorLanguage
): string {
  if (errorCode === 'not-allowed' || errorCode === 'service-not-allowed') {
    return language === 'Kannada'
      ? 'ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಅನುಮತಿ ನೀಡಿ ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ. (Microphone permission denied — you can type your question below.)'
      : 'Microphone permission denied. Please allow microphone access in your browser or type your question below.';
  }

  if (errorCode === 'audio-capture') {
    return 'No working microphone was detected on this device. You can still type your question below.';
  }

  if (errorCode === 'language-not-supported') {
    return language === 'Kannada'
      ? 'Kannada voice input (kn-IN) is unavailable in this browser — please type in Kannada or English below.'
      : 'Selected voice language is unavailable in this browser — please type your question below.';
  }

  if (errorCode === 'no-speech') {
    return 'No speech was detected. Try speaking clearly closer to the mic or type your question below.';
  }

  return `Voice input is currently unavailable (${errorCode}). Please type your question below.`;
}

export function getUnsupportedVoiceRecognitionMessage(language: SupportedTutorLanguage): string {
  return language === 'Kannada'
    ? 'Voice typing (SpeechRecognition API) is not supported in this browser — please type in Kannada or English below. (ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಟೈಪಿಂಗ್ ಲಭ್ಯವಿಲ್ಲ.)'
    : 'Voice recognition is not supported in this browser or environment. You can type your question below.';
}

export function speakTutorText(
  text: string,
  language: SupportedTutorLanguage,
  muted: boolean
): boolean {
  if (muted || typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    return false;
  }
  const clean = text.trim();
  if (!clean) return false;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(clean.slice(0, 320));
  utter.lang = getSpeechLocaleForLanguage(language);
  utter.rate = 1.0;
  window.speechSynthesis.speak(utter);
  return true;
}

export function stopTutorSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
