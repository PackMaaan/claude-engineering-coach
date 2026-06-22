import * as path from 'node:path';
import { Analyzer } from '../core/analyzer';
import { findLogsDirs, parseAllLogs } from '../core/parser';

let cached: Analyzer | undefined;

function logDirs(): string[] {
  const override = process.env.COACH_LOG_DIRS;
  if (override !== undefined) {
    return override.split(path.delimiter).filter(Boolean);
  }
  return findLogsDirs();
}

/** Build (once) and return the cached Analyzer over all local sessions. */
export function getAnalyzer(): Analyzer {
  if (!cached) {
    const result = parseAllLogs(logDirs());
    cached = new Analyzer(result.sessions, result.editLocIndex, result.workspaces);
  }
  return cached;
}

/** Drop the cache so the next getAnalyzer() re-parses from disk. */
export function reloadAnalyzer(): void {
  cached = undefined;
}
