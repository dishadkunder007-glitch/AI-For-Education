export type UserRole = 'student' | 'parent' | 'admin' | null;

export type EducationCategory = 'early' | 'school' | 'puc';

export type EarlyClass =
  | 'Nursery'
  | 'LKG'
  | 'UKG'
  | 'Class 1'
  | 'Class 2'
  | 'Class 3'
  | 'Class 4'
  | 'Class 5';

export type SchoolClass =
  | 'Class 6'
  | 'Class 7'
  | 'Class 8'
  | 'Class 9'
  | 'Class 10';

export type PucClass = '1st PUC' | '2nd PUC';

export type ClassLevel = EarlyClass | SchoolClass | PucClass;

export type BoardType = 'Karnataka State Board' | 'CBSE' | 'ICSE' | 'Other';

export type PucStream = 'Science' | 'Commerce' | 'Arts / Humanities';

export type PreferredLanguage = 'English' | 'Kannada' | 'Hindi' | 'Other';

export interface StudentProfile {
  name: string;
  email: string;
  ageOrDob?: string;
  category: EducationCategory;
  classLevel: ClassLevel;
  board: BoardType;
  stream?: PucStream;
  language: PreferredLanguage;
  xp: number;
  stars: number;
  streakDays: number;
  avatarColor?: string;
  onboarded: boolean;
}

export interface ParentProfile {
  name: string;
  email: string;
  contactNumber: string;
  linkedStudentName: string;
  linkedStudentClass: ClassLevel;
  dailyLimitMinutes: number;
}

export interface AdminProfile {
  name: string;
  email: string;
  roleTitle: string;
}

export interface EarlyActivitySlide {
  id: string;
  title: string;
  text: string;
  speakText: string;
  visualEmoji: string;
  visualBg: string;
  highlightWord: string;
  miniQuiz?: {
    question: string;
    options: { label: string; emoji: string; isCorrect: boolean }[];
    successMessage: string;
  };
}

export interface EarlyLearningCard {
  id: string;
  title: string;
  category:
    | 'English'
    | 'Mathematics'
    | 'Kannada / Regional Language'
    | 'Environmental Studies'
    | 'General Knowledge'
    | 'Stories'
    | 'Rhymes'
    | 'Creative Activities';
  subtitle: string;
  classGroups: ('Nursery' | 'LKG' | 'UKG' | 'Class 1-2' | 'Class 3-5')[];
  color: string;
  borderColor: string;
  iconName: string;
  emoji: string;
  starsReward: number;
  duration: string;
  slides: EarlyActivitySlide[];
}

export interface ResourceItem {
  id: string;
  title: string;
  subject: string;
  chapter: string;
  topic: string;
  type: 'Notes' | 'PDFs' | 'Videos' | 'Text Lessons' | 'Practice Questions' | 'Quizzes' | 'Flashcards';
  level: 'school' | 'puc';
  durationOrSize: string;
  summary: string;
}

export interface ChapterItem {
  id: string;
  number: number;
  title: string;
  subBranch?: 'Physics' | 'Chemistry' | 'Biology' | 'History' | 'Geography' | 'Civics' | 'Economics' | 'Core';
  topics: string[];
  completed: boolean;
  duration: string;
  summary: string;
  keyFormulaOrConcept: string[];
  flashcards: { front: string; back: string }[];
  quiz: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
}

export interface SubjectItem {
  id: string;
  name: string;
  category: 'school' | 'puc';
  stream?: PucStream;
  color: string;
  icon: string;
  description: string;
  chapters: ChapterItem[];
}

export interface StudyTask {
  id: string;
  title: string;
  subject: string;
  due: string;
  completed: boolean;
}
