import type { Analyzer } from '../core/analyzer';
import type { DateFilter } from '../core/types';
import { redactSecrets } from '../core/redact-secrets';
import { trustStatus, trustApprove, trustRevoke } from './trust.js';
import {
  formatSummary, formatActivity, formatCredits, formatCodeProduction,
  formatFlow, formatPatterns, formatInsights, formatWellbeing,
  formatWorkflows, formatHarnessComparison, formatSessions, formatContextHealth,
} from '../core/formatters';

export const DEFAULT_WINDOW_DAYS = 90;

export interface ToolDef {
  name: string;
  description: string;
  inputSchema: object;
}

const FILTER_PROPS = {
  fromDate: { type: 'string', description: 'ISO date (YYYY-MM-DD) for range start' },
  toDate: { type: 'string', description: 'ISO date (YYYY-MM-DD) for range end' },
  workspaceId: { type: 'string', description: 'Filter to a workspace ID' },
  harness: { type: 'string', description: 'Filter to an AI tool (e.g. "Claude", "Codex", "OpenCode", "VS Code")' },
} as const;

const FILTER_SCHEMA = { type: 'object', properties: { ...FILTER_PROPS } };

/** Format a Date as YYYY-MM-DD (UTC). */
function isoDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function parseFilter(input: Record<string, unknown>, now: Date = new Date()): DateFilter {
  const f: DateFilter = {};
  if (typeof input.fromDate === 'string') f.fromDate = input.fromDate;
  if (typeof input.toDate === 'string') f.toDate = input.toDate;
  if (typeof input.workspaceId === 'string') f.workspaceId = input.workspaceId;
  if (typeof input.harness === 'string') f.harness = input.harness;
  // Default window: last DEFAULT_WINDOW_DAYS days when no explicit dates given.
  if (!f.fromDate && !f.toDate) {
    const from = new Date(now);
    from.setUTCDate(from.getUTCDate() - DEFAULT_WINDOW_DAYS);
    f.fromDate = isoDay(from);
  }
  return f;
}

type Runner = (analyzer: Analyzer, input: Record<string, unknown>) => unknown | Promise<unknown>;

const RUNNERS: Record<string, { def: ToolDef; run: Runner }> = {
  coach_summary: {
    def: { name: 'coach_summary', description: 'High-level summary of AI coding usage: session counts, recommendations, and top anti-patterns. Start here.', inputSchema: FILTER_SCHEMA },
    run: (a, i) => formatSummary(a, parseFilter(i)),
  },
  coach_activity: {
    def: { name: 'coach_activity', description: 'Daily activity: requests, lines of code, sessions, and per-harness breakdown.', inputSchema: FILTER_SCHEMA },
    run: (a, i) => formatActivity(a, parseFilter(i)),
  },
  coach_credits: {
    def: { name: 'coach_credits', description: 'AI credit usage with per-model breakdown, daily trend, and most expensive requests.', inputSchema: FILTER_SCHEMA },
    run: (a, i) => formatCredits(a, parseFilter(i)),
  },
  coach_codeProduction: {
    def: { name: 'coach_codeProduction', description: 'Code production: AI vs user LOC, language breakdown, workspace distribution.', inputSchema: FILTER_SCHEMA },
    run: (a, i) => formatCodeProduction(a, parseFilter(i)),
  },
  coach_flow: {
    def: { name: 'coach_flow', description: 'Flow state: deep-work scores, best hours, follow-up latency, session continuity.', inputSchema: FILTER_SCHEMA },
    run: (a, i) => formatFlow(a, parseFilter(i)),
  },
  coach_patterns: {
    def: { name: 'coach_patterns', description: 'Detected anti-patterns and practice recommendations with severity and trends.', inputSchema: FILTER_SCHEMA },
    run: (a, i) => formatPatterns(a, parseFilter(i)),
  },
  coach_insights: {
    def: { name: 'coach_insights', description: 'Advanced insights: learning velocity, intent classification, prompt maturity, sustainable pace.', inputSchema: FILTER_SCHEMA },
    run: (a, i) => formatInsights(a, parseFilter(i)),
  },
  coach_wellbeing: {
    def: { name: 'coach_wellbeing', description: 'Work-life balance score, time distribution, weekend ratio, and burnout risk.', inputSchema: FILTER_SCHEMA },
    run: (a, i) => formatWellbeing(a, parseFilter(i)),
  },
  coach_workflows: {
    def: { name: 'coach_workflows', description: 'Repeated workflow clusters that could be automated, with draft skill suggestions.', inputSchema: FILTER_SCHEMA },
    run: (a, i) => formatWorkflows(a, parseFilter(i)),
  },
  coach_harnessComparison: {
    def: { name: 'coach_harnessComparison', description: 'Compare AI coding tools side-by-side: sessions, requests, LOC, models, cancel rates.', inputSchema: FILTER_SCHEMA },
    run: (a, i) => formatHarnessComparison(a, parseFilter(i)),
  },
  coach_sessions: {
    def: {
      name: 'coach_sessions',
      description: 'Browse or search individual coding sessions. Use sessionId for detail, or page/search to browse.',
      inputSchema: {
        type: 'object',
        properties: {
          sessionId: { type: 'string', description: 'Detail for a specific session' },
          page: { type: 'number', description: 'Page number (1-based)' },
          pageSize: { type: 'number', description: 'Sessions per page (max 50)' },
          search: { type: 'string', description: 'Search workspace or message content' },
          ...FILTER_PROPS,
        },
      },
    },
    run: (a, i) => formatSessions(
      a,
      {
        sessionId: typeof i.sessionId === 'string' ? i.sessionId : undefined,
        page: typeof i.page === 'number' ? i.page : undefined,
        pageSize: typeof i.pageSize === 'number' ? i.pageSize : undefined,
        search: typeof i.search === 'string' ? i.search : undefined,
      },
      parseFilter(i),
    ),
  },
  coach_contextHealth: {
    def: { name: 'coach_contextHealth', description: 'Context management health: compaction, config scores, agentic readiness, instruction quality.', inputSchema: FILTER_SCHEMA },
    run: (a, i) => formatContextHealth(a, parseFilter(i)),
  },
  coach_trust: {
    def: {
      name: 'coach_trust',
      description:
        'Review and control which personal rule files (~/.ai-engineer-coach/rules) may execute. ' +
        'Rule files contain detection DSL and are BLOCKED until approved here. ' +
        'Action "status" lists approved files and pending (blocked) files with a content preview and sha256. ' +
        'Action "approve" activates a pending file and requires its path plus the exact sha256 from status -- ' +
        'only call it after showing the user the pending file and receiving their explicit approval. ' +
        'Action "revoke" withdraws a previous approval and blocks the file again.',
      inputSchema: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['status', 'approve', 'revoke'], description: 'Defaults to "status"' },
          path: { type: 'string', description: 'Absolute path of the rule file (approve / revoke)' },
          sha256: { type: 'string', description: 'Content hash from the status listing (approve only)' },
        },
      },
    },
    run: (_a, i) => {
      const action = typeof i.action === 'string' ? i.action : 'status';
      const p = typeof i.path === 'string' ? i.path : '';
      const hash = typeof i.sha256 === 'string' ? i.sha256 : '';
      if (action === 'approve') return trustApprove(p, hash);
      if (action === 'revoke') return trustRevoke(p);
      return trustStatus();
    },
  },
};

export const TOOL_DEFS: ToolDef[] = Object.values(RUNNERS).map(r => r.def);

/** Run a tool and return a redacted JSON string. Throws on unknown tool. */
export async function runTool(analyzer: Analyzer, name: string, input: Record<string, unknown>): Promise<string> {
  const entry = RUNNERS[name];
  if (!entry) throw new Error(`Unknown tool: ${name}`);
  const data = await entry.run(analyzer, input ?? {});
  return redactSecrets(JSON.stringify(data, null, 2));
}
