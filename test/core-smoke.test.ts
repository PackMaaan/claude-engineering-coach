import { describe, it, expect } from 'vitest';
import { Analyzer } from '../core/analyzer';
import { formatSummary } from '../core/formatters';
import { findLogsDirs, parseAllLogs } from '../core/parser';

describe('vendored core loads headless (no vscode)', () => {
  it('constructs an Analyzer from empty sessions and formats a summary', () => {
    const analyzer = new Analyzer([]);
    const summary = formatSummary(analyzer);
    expect(summary).toBeTypeOf('object');
    expect(summary).not.toBeNull();
  });

  it('exposes the parser entrypoints', () => {
    expect(typeof findLogsDirs).toBe('function');
    expect(typeof parseAllLogs).toBe('function');
    // findLogsDirs must not throw (reads env/home only)
    expect(Array.isArray(findLogsDirs())).toBe(true);
  });
});
