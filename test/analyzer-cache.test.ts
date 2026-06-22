import { describe, it, expect, beforeEach } from 'vitest';
import { getAnalyzer, reloadAnalyzer } from '../mcp/analyzer-cache';
import { Analyzer } from '../core/analyzer';

describe('analyzer-cache', () => {
  beforeEach(() => {
    // Point dir discovery at an empty temp dir so the test is deterministic.
    process.env.COACH_LOG_DIRS = '';
    reloadAnalyzer();
  });

  it('returns a cached Analyzer instance', () => {
    const a = getAnalyzer();
    expect(a).toBeInstanceOf(Analyzer);
    expect(getAnalyzer()).toBe(a); // same cached instance
  });

  it('reload produces a fresh instance', () => {
    const a = getAnalyzer();
    reloadAnalyzer();
    expect(getAnalyzer()).not.toBe(a);
  });
});
