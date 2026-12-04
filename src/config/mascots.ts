import mascotsJson from '../../backend/src/config/mascots.json';
import { EducationCategory } from '../types';

export interface StageMascotInfo {
  id: string;
  artType: 'chintu' | 'vikram' | 'ananya';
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

const STAGES = mascotsJson.stages as Record<EducationCategory, StageMascotInfo>;

const ALIAS_MAP = new Map<string, EducationCategory>();
for (const [stage, def] of Object.entries(STAGES) as [EducationCategory, StageMascotInfo][]) {
  ALIAS_MAP.set(def.id.toLowerCase(), stage);
  ALIAS_MAP.set(def.name.toLowerCase(), stage);
  ALIAS_MAP.set(def.nameKn.toLowerCase(), stage);
  for (const alias of def.legacyAliases) {
    ALIAS_MAP.set(alias.toLowerCase(), stage);
  }
}

export function getStageMascot(stage: EducationCategory): StageMascotInfo {
  return STAGES[stage] || STAGES.school;
}

export function resolveMascotName(rawName?: string | null, fallbackStage: EducationCategory = 'school'): string {
  if (!rawName) return getStageMascot(fallbackStage).name;
  const matched = ALIAS_MAP.get(rawName.trim().toLowerCase());
  return matched ? STAGES[matched].name : rawName;
}

export function resolveStageFromMascot(rawName?: string | null, fallbackStage: EducationCategory = 'school'): EducationCategory {
  if (!rawName) return fallbackStage;
  return ALIAS_MAP.get(rawName.trim().toLowerCase()) || fallbackStage;
}
