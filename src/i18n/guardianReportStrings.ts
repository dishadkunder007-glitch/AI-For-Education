import { FeatureUiLang } from './teachBackMistakeStrings';

export interface GuardianReportCopy {
  badge: string;
  title: string;
  subtitle: string;
  last7Days: string;
  printBtn: string;
  copyBtn: string;
  copiedBtn: string;
  whatsappBtn: string;
  fullPageBtn: string;
  chaptersLabel: string;
  minsSuffix: string;
  quizTrendLabel: string;
  teachBackLabel: string;
  topPatternLabel: string;
  storyTitle: string;
  homeTipBadge: string;
  noSubjectKnowledgeNote: string;
  trendUp: string;
  trendDown: string;
  trendSteady: string;
  trendNone: string;
  consentMissingTitle: string;
  offlinePrompt: string;
  signInBtn: string;
}

export function getGuardianReportCopy(lang: FeatureUiLang): GuardianReportCopy {
  if (lang === 'KN') {
    return {
      badge: 'ಪೋಷಕರ ಸೇತುವೆ • 7 ದಿನಗಳ ಸಾರಾಂಶ',
      title: 'ಪೋಷಕರ ವಾರದ ಕಲಿಕಾ ವರದಿ',
      subtitle: 'ಪಠ್ಯಪುಸ್ತಕದ ಸಹಾಯವಿಲ್ಲದೆ ಮಗುವಿನ ಪ್ರಗತಿಯನ್ನು ತಿಳಿಯಲು ಸರಳ ಮಾರ್ಗದರ್ಶಿ.',
      last7Days: 'ಕಳೆದ 7 ದಿನಗಳು',
      printBtn: 'ಪ್ರಿಂಟ್ ಮಾಡಿ',
      copyBtn: 'ಸಂದೇಶ ಕಾಪಿ ಮಾಡಿ',
      copiedBtn: 'ಕಾಪಿ ಆಯಿತು!',
      whatsappBtn: 'WhatsApp ಹಂಚಿ',
      fullPageBtn: 'ಪ್ರಿಂಟ್ ಪುಟ ತೆರೆಯಿರಿ',
      chaptersLabel: 'ಓದಿದ ಪಾಠಗಳು',
      minsSuffix: 'ನಿಮಿಷ ಅಭ್ಯಾಸ',
      quizTrendLabel: 'ಕ್ವಿಜ್ ಪ್ರಗತಿ',
      teachBackLabel: 'ಕಲಿಸಿ ಪರೀಕ್ಷಿಸಿ',
      topPatternLabel: 'ಗಮನಿಸಬೇಕಾದ ಅಂಶ',
      storyTitle: 'ಈ ವಾರದ ಪ್ರಗತಿ ಕಥೆ',
      homeTipBadge: 'ಮನೆಯಲ್ಲಿ ಇದನ್ನು ಮಾಡಿ (ಪುಸ್ತಕದ ಜ್ಞಾನ ಬೇಕಿಲ್ಲ)',
      noSubjectKnowledgeNote: 'ಪೋಷಕರು ಪಾಠವನ್ನು ಓದಬೇಕಿಲ್ಲ — ಕೇವಲ ಪ್ರೀತಿಯ ಮಾತುಕತೆ ಸಾಕು.',
      trendUp: 'ಮೇಲೇರಿದೆ',
      trendDown: 'ಸ್ವಲ್ಪ ಅಭ್ಯಾಸ ಬೇಕು',
      trendSteady: 'ಸ್ಥಿರವಾಗಿದೆ',
      trendNone: 'ಇನ್ನೂ ಕ್ವಿಜ್ ಇಲ್ಲ',
      consentMissingTitle: 'ಪೋಷಕರ ಸಮ್ಮತಿ ಅಗತ್ಯವಿದೆ',
      offlinePrompt: 'ಮಗುವಿನ ವಾರದ ವರದಿಯನ್ನು ಸಿಂಕ್ ಮಾಡಲು ಆನ್‌ಲೈನ್ ವಿದ್ಯಾರ್ಥಿ ಖಾತೆಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ.',
      signInBtn: 'ಆನ್‌ಲೈನ್ ಸೈನ್ ಇನ್',
    };
  }

  return {
    badge: 'Guardian Bridge • 7-Day Home Summary',
    title: 'Parent / Guardian Weekly Report',
    subtitle: 'Plain, warm updates designed so every family can support learning—even without knowing the school syllabus.',
    last7Days: 'Last 7 Days',
    printBtn: 'Print Report',
    copyBtn: 'Copy Summary',
    copiedBtn: 'Copied!',
    whatsappBtn: 'Share via WhatsApp',
    fullPageBtn: 'Printable View',
    chaptersLabel: 'Lessons Studied',
    minsSuffix: 'mins active study',
    quizTrendLabel: 'Quiz Trend',
    teachBackLabel: 'Teach-Back Score',
    topPatternLabel: 'Pattern to Support',
    storyTitle: 'This Week in Plain Words',
    homeTipBadge: 'Do This at Home (No Subject Knowledge Needed)',
    noSubjectKnowledgeNote: 'You do not need to check answers or know the syllabus—your encouragement builds daily confidence.',
    trendUp: 'Improving',
    trendDown: 'Needs gentle review',
    trendSteady: 'Steady',
    trendNone: 'No quiz yet',
    consentMissingTitle: 'Guardian Consent Needed',
    offlinePrompt: 'Sign in with an online ANVIKSHA Student account to load your 7-day Guardian Weekly Report.',
    signInBtn: 'Sign in Online',
  };
}
