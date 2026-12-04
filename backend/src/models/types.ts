import { z } from 'zod';

export const EducationStageSchema = z.enum(['early', 'school', 'puc']);

export type EducationStage = z.infer<typeof EducationStageSchema>;

export interface AuthenticatedStudent {
  id: string;
  email: string;
  role: 'student';
}

export interface StudentAcademicContext {
  studentId: string;
  name: string;
  isUnder18: boolean;
  educationStage: EducationStage;
  classLevel: string;
  board: string;
  stream?: string | null;
  scienceCombo?: string | null;
  preferredLanguage: string;
  activeSubject?: string;
  activeChapter?: string;
  activeTopic?: string;
  activeActivity?: string;
}

export interface RetrievedChunkDTO {
  chunkId: string;
  documentId: string;
  sourceKey: string;
  title: string;
  sourceType: string;
  educationStage: string;
  classLevel: string | null;
  stream: string | null;
  subject: string;
  chapter: string | null;
  topic: string | null;
  language: string;
  content: string;
  similarity: number;
}
