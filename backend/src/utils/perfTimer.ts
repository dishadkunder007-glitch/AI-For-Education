import { logger } from '../config/logger.js';

export interface PerfTimings {
  route: string;
  ragMs: number;
  promptMs: number;
  llmMs: number;
  toolMs: number;
  dbMs: number;
  totalMs: number;
  extra?: Record<string, number | string | boolean>;
}

const perfRecords: PerfTimings[] = [];

export function recordPerfTiming(entry: PerfTimings): void {
  perfRecords.push(entry);
  if (perfRecords.length > 100) perfRecords.shift();
  logger.info(`[PERF] ${entry.route}`, {
    ragMs: Math.round(entry.ragMs),
    promptMs: Math.round(entry.promptMs),
    llmMs: Math.round(entry.llmMs),
    toolMs: Math.round(entry.toolMs),
    dbMs: Math.round(entry.dbMs),
    totalMs: Math.round(entry.totalMs),
    ...(entry.extra || {}),
  });
}

export function getRecentPerfTimings(): PerfTimings[] {
  return [...perfRecords];
}
