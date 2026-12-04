import { SchoolClass } from '../types';

export type SchoolBankMode = 'practice' | 'quiz' | 'mock';

export type SchoolSubjectName =
  | 'Mathematics'
  | 'Science'
  | 'Social Science'
  | 'English'
  | 'Kannada (ಕನ್ನಡ)'
  | 'Hindi (हिन्दी)';

export type SchoolQuestionDifficulty = 'Easy' | 'Medium' | 'Challenge';

export interface SchoolAssessmentQuestion {
  id: string;
  classLevel: SchoolClass;
  bank: SchoolBankMode;
  subject: SchoolSubjectName;
  chapter: string;
  topic: string;
  difficulty: SchoolQuestionDifficulty;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type CompactQuestionTuple = [
  id: string,
  chapter: string,
  topic: string,
  difficulty: SchoolQuestionDifficulty,
  question: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanation: string,
];

export function mapQuestions(
  classLevel: SchoolClass,
  bank: SchoolBankMode,
  subject: SchoolSubjectName,
  items: CompactQuestionTuple[],
): SchoolAssessmentQuestion[] {
  return items.map(([id, chapter, topic, difficulty, question, options, correctIndex, explanation]) => ({
    id,
    classLevel,
    bank,
    subject,
    chapter,
    topic,
    difficulty,
    question,
    options,
    correctIndex,
    explanation,
  }));
}
