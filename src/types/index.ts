export type UserRole = 'student' | null;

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

export type PucScienceCombo = 'PCMB' | 'PCMC';

export type PreferredLanguage =
  | 'English'
  | 'Kannada'
  | 'Telugu'
  | 'Tamil'
  | 'Hindi'
  | 'Malayalam'
  | 'Other';

export interface StudentProfile {
  name: string;
  email: string;
  ageOrDob?: string;
  isUnder18?: boolean;
  guardianAssisted?: boolean;
  guardianName?: string;
  guardianRelation?: string;
  guardianContact?: string;
  guardianConsentAccepted?: boolean;
  category: EducationCategory;
  classLevel: ClassLevel;
  board: BoardType;
  stream?: PucStream;
  scienceCombo?: PucScienceCombo;
  language: PreferredLanguage;
  xp: number;
  stars: number;
  streakDays: number;
  avatarColor?: string;
  onboarded: boolean;
}

export interface BadgeItem {
  id: string;
  title: string;
  description: string;
  emoji: string;
  tier: 'Bronze' | 'Silver' | 'Gold' | 'Diamond';
  requirementLabel: string;
}

export interface JackpotEvent {
  id: number;
  points: number;
  stars: number;
  attempt: number;
  label: string;
}

export interface EarlyActivitySlide {
  id: string;
  title: string;
  text: string;
  speakText: string;
  mood: 'happy' | 'moral' | 'adventure' | 'emotional' | 'educational';
  visualEmoji: string;
  visualBg: string;
  highlightWord: string;
  miniQuiz?: {
    question: string;
    options: { label: string; emoji: string; isCorrect: boolean }[];
    successMessage: string;
    hint?: string;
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

export interface MoralStoryScene {
  caption: string;
  narration: string;
  emojiScene: string;
  bgGradient: string;
}

export interface MoralStoryItem {
  id: string;
  title: string;
  description: string;
  moral: string;
  ageGroup: 'Ages 3–5' | 'Ages 6–8' | 'Ages 8–10';
  difficulty: 'Easy' | 'Medium' | 'Explorer';
  language: 'English' | 'Kannada';
  durationSec: number;
  thumbnailEmoji: string;
  thumbnailBg: string;
  scenes: MoralStoryScene[];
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

export interface MindMapNode {
  id: string;
  label: string;
  definition: string;
  explanation: string;
  children?: MindMapNode[];
}

export interface ChapterSummaryData {
  overview: string;
  keyConcepts: string[];
  definitions: { term: string; meaning: string }[];
  formulas: string[];
  mainPoints: string[];
  examRevisionNotes: string[];
  importantQuestions: string[];
}

export interface ChapterItem {
  id: string;
  number: number;
  title: string;
  subBranch?: 'Physics' | 'Chemistry' | 'Biology' | 'History' | 'Geography' | 'Civics' | 'Economics' | 'Core';
  learningObjectives?: string[];
  topics: string[];
  completed: boolean;
  duration: string;
  summary: string;
  summaryData?: ChapterSummaryData;
  mindMap?: MindMapNode;
  videoResource?: { title: string; url: string; source: string };
  textbookRef?: string;
  keyFormulaOrConcept: string[];
  flashcards: { front: string; back: string; hint?: string; tag?: string }[];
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

export interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  type: 'study' | 'exam' | 'assignment' | 'goal' | 'revision' | 'reminder';
  subject: string;
  completed: boolean;
}

export interface DailyProgressPoint {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  studyMinutes: number;
  chaptersCompleted: number;
  progressScore: number;
}

export interface SubLevelItem {
  id: string;
  code: string;
  title: string;
  mode: 'lesson' | 'mindmap' | 'flashcards' | 'quiz';
  subjectId: string;
  chapterId: string;
}

export interface RoadmapLevelItem {
  level: number;
  title: string;
  subtitle: string;
  heroName: string;
  heroTagline: string;
  subjectIds: string[];
  requiredChapterIds: string[];
  sublevels?: SubLevelItem[];
  accentColor: string;
}

export interface CareerGuideItem {
  id: string;
  category: 'Engineering and Technology' | 'Medical and Healthcare' | 'Commerce' | 'Arts and Other Careers';
  stream?: PucStream | 'All Streams';
  title: string;
  overview: string;
  requiredSubjects: string;
  eligibility: string;
  entranceExams: string[];
  courseOptions: string[];
  skills: string[];
  opportunities: string[];
  pathwaySteps?: string[];
  verifiedPortal?: { label: string; url: string };
}

export interface PracticalLabItem {
  id: string;
  stream: PucStream;
  subject: string;
  title: string;
  type: 'Practical Lab' | 'Case Study';
  equipment: string[];
  procedure: string[];
  observations: string;
  conclusion: string;
  videoTitle: string;
  externalUrl: string;
  externalSource: string;
}

export interface PreviousYearPaper {
  id: string;
  stage: 'class10' | 'puc';
  stream?: PucStream;
  board: BoardType;
  subject: string;
  year: number;
  paperType: 'Authentic Previous Year Paper' | 'Official Sample / Model Paper';
  title: string;
  duration: string;
  maxMarks: number;
  sampleQuestions: string[];
}
