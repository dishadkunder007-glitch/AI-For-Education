import fs from 'node:fs';
import { StudentAcademicContext } from '../models/types.js';

export type EducationStageKey = StudentAcademicContext['educationStage'];

export interface StageMascotDefinition {
  id: string;
  artType: string;
  name: string;
  nameKn: string;
  role: string;
  roleKn: string;
  personalityLine: string;
  personalityLineKn: string;
  introEn: string;
  introKn: string;
  legacyAliases: string[];
}

interface MascotsJsonShape {
  stages: Record<EducationStageKey, StageMascotDefinition>;
}

const candidateUrls = [
  new URL('./mascots.json', import.meta.url),
  new URL('../../../src/config/mascots.json', import.meta.url),
];
const resolvedUrl = candidateUrls.find((u) => fs.existsSync(u)) || candidateUrls[0];
const rawJson = fs.readFileSync(resolvedUrl, 'utf8');
export const MASCOTS_CONFIG = JSON.parse(rawJson) as MascotsJsonShape;

const ALIAS_TO_STAGE = new Map<string, EducationStageKey>();
for (const [stageKey, def] of Object.entries(MASCOTS_CONFIG.stages) as [
  EducationStageKey,
  StageMascotDefinition,
][]) {
  ALIAS_TO_STAGE.set(def.id.toLowerCase(), stageKey);
  ALIAS_TO_STAGE.set(def.name.toLowerCase(), stageKey);
  ALIAS_TO_STAGE.set(def.nameKn.toLowerCase(), stageKey);
  for (const alias of def.legacyAliases) {
    ALIAS_TO_STAGE.set(alias.toLowerCase(), stageKey);
  }
}

export function getMascotForStage(stage: EducationStageKey): StageMascotDefinition {
  return MASCOTS_CONFIG.stages[stage] || MASCOTS_CONFIG.stages.school;
}

export function resolveMascotName(rawMascot?: string | null, fallbackStage: EducationStageKey = 'school'): string {
  if (!rawMascot) return getMascotForStage(fallbackStage).name;
  const matchedStage = ALIAS_TO_STAGE.get(rawMascot.trim().toLowerCase());
  if (matchedStage) {
    return MASCOTS_CONFIG.stages[matchedStage].name;
  }
  return rawMascot;
}

export function resolveMascotStage(rawMascot?: string | null, fallbackStage: EducationStageKey = 'school'): EducationStageKey {
  if (!rawMascot) return fallbackStage;
  return ALIAS_TO_STAGE.get(rawMascot.trim().toLowerCase()) || fallbackStage;
}
