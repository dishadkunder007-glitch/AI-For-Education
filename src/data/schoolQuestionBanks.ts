import { CLASS_6_QUESTIONS } from './schoolBanks/class6';
import { CLASS_7_QUESTIONS } from './schoolBanks/class7';
import { CLASS_8_QUESTIONS } from './schoolBanks/class8';
import { CLASS_9_QUESTIONS } from './schoolBanks/class9';
import { CLASS_10_QUESTIONS } from './schoolBanks/class10';
import { SchoolAssessmentQuestion } from './schoolQuestionTypes';

export type { SchoolAssessmentQuestion, SchoolBankMode, SchoolSubjectName } from './schoolQuestionTypes';

export const ALL_SCHOOL_QUESTIONS: SchoolAssessmentQuestion[] = [
  ...CLASS_6_QUESTIONS,
  ...CLASS_7_QUESTIONS,
  ...CLASS_8_QUESTIONS,
  ...CLASS_9_QUESTIONS,
  ...CLASS_10_QUESTIONS,
];

export const SCHOOL_PRACTICE_BANK: SchoolAssessmentQuestion[] = ALL_SCHOOL_QUESTIONS.filter(
  (q) => q.bank === 'practice'
);

export const SCHOOL_QUIZ_BANK: SchoolAssessmentQuestion[] = ALL_SCHOOL_QUESTIONS.filter(
  (q) => q.bank === 'quiz'
);

export const SCHOOL_MOCK_TEST_BANK: SchoolAssessmentQuestion[] = ALL_SCHOOL_QUESTIONS.filter(
  (q) => q.bank === 'mock'
);
