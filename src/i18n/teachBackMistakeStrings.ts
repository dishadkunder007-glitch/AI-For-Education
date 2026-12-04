import { EducationCategory } from '../types';
import { getStageMascot } from '../config/mascots';

export type FeatureUiLang = 'EN' | 'KN';

export interface TeachBackMistakeCopy {
  teachBackTitle: string;
  teachBackSubtitle: string;
  launchButtonLabel: string;
  chooseConceptLabel: string;
  customConceptPlaceholder: string;
  startTeachingBtn: string;
  typeOrSpeakPlaceholder: string;
  sendExplanationBtn: string;
  finishAndEvaluateBtn: string;
  micListenLabel: string;
  micUnsupportedHint: string;
  explainedWellTitle: string;
  skippedTitle: string;
  needsFixingTitle: string;
  revisePartBtn: string;
  playAgainBtn: string;
  whyWrongBtn: string;
  analyzingMistakes: string;
  fingerprintTitle: string;
  revisionPlanTitle: string;
  startRevisionBtn: string;
  emptyMistakesMsg: string;
  categoryLabels: Record<string, string>;
}

export function getTeachBackMistakeCopy(
  lang: FeatureUiLang,
  stage: EducationCategory
): TeachBackMistakeCopy {
  const mascot = getStageMascot(stage);
  if (lang === 'KN') {
    return {
      teachBackTitle: 'ಕಲಿಸಿ ಪರೀಕ್ಷಿಸಿ (Teach-Back Mode)',
      teachBackSubtitle: `${mascot.nameKn}ಗೆ ಪಾಠ ಕಲಿಸಿ — ಸುಲಭವಾಗಿ ವಿವರಿಸಿ, ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ ಮತ್ತು ಅಂಕ ಪಡೆಯಿರಿ!`,
      launchButtonLabel: 'ಮ್ಯಾಸ್ಕಾಟ್‌ಗೆ ಕಲಿಸಿ',
      chooseConceptLabel: 'ಕಲಿಸಲು ವಿಷಯವನ್ನು ಆರಿಸಿ:',
      customConceptPlaceholder: 'ಅಥವಾ ನಿಮ್ಮದೇ ಪರಿಕಲ್ಪನೆ ಟೈಪ್ ಮಾಡಿ...',
      startTeachingBtn: 'ಕಲಿಸುವುದನ್ನು ಪ್ರಾರಂಭಿಸಿ',
      typeOrSpeakPlaceholder: 'ನಿಮ್ಮ ವಿವರಣೆಯನ್ನು ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮೈಕ್ ಒತ್ತಿ...',
      sendExplanationBtn: 'ಕಳುಹಿಸಿ',
      finishAndEvaluateBtn: 'ಮುಗಿಸಿ ಮತ್ತು ಅಂಕ ಪಡೆಯಿರಿ',
      micListenLabel: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ...',
      micUnsupportedHint: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ವಾಯ್ಸ್ ಟೈಪಿಂಗ್ ಲಭ್ಯವಿಲ್ಲ — ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.',
      explainedWellTitle: 'ನೀವು ಚೆನ್ನಾಗಿ ವಿವರಿಸಿದ ಅಂಶಗಳು',
      skippedTitle: 'ನೀವು ಬಿಟ್ಟ ಪ್ರಮುಖ ಅಂಶಗಳು',
      needsFixingTitle: 'ತಿದ್ದುಪಡಿ ಅಗತ್ಯವಿರುವ ಅಂಶಗಳು',
      revisePartBtn: 'ಈ ಭಾಗವನ್ನು ಪುನಃ ಓದಿ',
      playAgainBtn: 'ಹೊಸ ವಿಷಯ ಕಲಿಸಿ',
      whyWrongBtn: 'ಇವು ಏಕೆ ತಪ್ಪಾದವು? (Mistake Autopsy)',
      analyzingMistakes: 'ತಪ್ಪುಗಳ ಕಾರಣಗಳನ್ನು ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ...',
      fingerprintTitle: 'ನನ್ನ ತಪ್ಪುಗಳ ನಕ್ಷೆ (Mistake Fingerprint)',
      revisionPlanTitle: 'ವೈಯಕ್ತಿಕ ಪುನರವಲೋಕನ ಯೋಜನೆ',
      startRevisionBtn: 'ಪುನರವಲೋಕನ ಪ್ರಾರಂಭಿಸಿ',
      emptyMistakesMsg: 'ಇನ್ನೂ ಯಾವುದೇ ತಪ್ಪುಗಳ ಮಾದರಿ ದಾಖಲಾಗಿಲ್ಲ. ಕ್ವಿಜ್‌ಗಳನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ!',
      categoryLabels: {
        CARELESS_SLIP: stage === 'early' ? 'ಅರೆರೆ, ಚಿಕ್ಕ ಆತುರದ ತಪ್ಪು!' : 'ಆತುರದ ತಪ್ಪು (Careless Slip)',
        CONCEPT_GAP: stage === 'early' ? 'ಮೂಲ ನಿಯಮದ ಪುನರವಲೋಕನ ಬೇಕು' : 'ಪರಿಕಲ್ಪನೆ ಕೊರತೆ (Concept Gap)',
        MISREAD_QUESTION: 'ಪ್ರಶ್ನೆ ಓದುವಲ್ಲಿ ಗೊಂದಲ',
        CALCULATION_ERROR: 'ಲೆಕ್ಕಾಚಾರದ ತಪ್ಪು',
        TIME_PRESSURE: 'ಸಮಯದ ಒತ್ತಡ',
        OTHER: 'ಇತರೆ',
      },
    };
  }

  return {
    teachBackTitle: 'Teach-Back Mode',
    teachBackSubtitle:
      stage === 'early'
        ? `Be the teacher! Explain this topic simply to ${mascot.name}.`
        : stage === 'puc'
          ? `Reinforce exam mastery by teaching ${mascot.name} step-by-step against syllabus benchmarks.`
          : `Explain this chapter concept to ${mascot.name} and earn XP & Teacher badges!`,
    launchButtonLabel: 'Teach it back',
    chooseConceptLabel: 'Pick a chapter concept to teach:',
    customConceptPlaceholder: 'Or enter a custom topic/concept...',
    startTeachingBtn: 'Start Teaching',
    typeOrSpeakPlaceholder: 'Explain simply or tap the mic...',
    sendExplanationBtn: 'Send',
    finishAndEvaluateBtn: 'Finish & Get Score',
    micListenLabel: 'Listening...',
    micUnsupportedHint: 'Speech input is unsupported in this browser — type your explanation below.',
    explainedWellTitle: 'You explained well',
    skippedTitle: 'You skipped',
    needsFixingTitle: 'Needs fixing',
    revisePartBtn: 'Revise this part',
    playAgainBtn: 'Teach Another Concept',
    whyWrongBtn: 'Why did I get these wrong?',
    analyzingMistakes: 'Diagnosing answer patterns...',
    fingerprintTitle: 'My Mistake Fingerprint',
    revisionPlanTitle: 'Personalised Revision Plan',
    startRevisionBtn: 'Start revision',
    emptyMistakesMsg:
      'No analyzed mistake patterns yet. Complete topic quizzes to unlock your Mistake Fingerprint!',
    categoryLabels: {
      CARELESS_SLIP:
        stage === 'early'
          ? 'Oops, a silly slip!'
          : stage === 'puc'
            ? 'Careless Slip (Speed/Verification)'
            : 'Careless Slip',
      CONCEPT_GAP:
        stage === 'early'
          ? 'Let’s revisit this story rule!'
          : stage === 'puc'
            ? 'Conceptual / Prerequisite Gap'
            : 'Concept Gap',
      MISREAD_QUESTION:
        stage === 'early' ? 'Tricky clue words missed!' : 'Misread Question / Qualifier',
      CALCULATION_ERROR:
        stage === 'early' ? 'Number step mix-up!' : 'Calculation / Sign Error',
      TIME_PRESSURE: 'Time Pressure',
      OTHER: 'General Review Needed',
    },
  };
}
