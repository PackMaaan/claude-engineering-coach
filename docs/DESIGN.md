# Design — claude-engineering-coach

A **native Claude Code plugin** that coaches you on your AI-assisted coding, right
inside Claude Code.

It reuses the analytics engine of Microsoft's
[AI Engineering Coach](https://github.com/microsoft/ai-engineering-coach) — but that
project is a **VS Code / GitHub Copilot** extension; you can only see your coaching by
opening VS Code or the Copilot app. **This project is built for Claude Code specifically:**
it ships as a Claude Code plugin (MCP server + `/coach:*` slash commands), so the coaching
lives where you already work — the Claude Code terminal. Not affiliated with Microsoft.

---

## 1. Why

Upstream *already* parses Claude Code logs
(`~/.claude/projects/<encoded-project>/<session-uuid>.jsonl`, including
`.../subagents/agent-*.jsonl`) and even registers a harness literally named **"Claude Code"**.
What it lacks is a way to *run inside Claude Code*. Its analytics core, however, is plain
TypeScript with only a thin VS Code coupling at the result-wrapper layer — so the core can be
reused verbatim and re-fronted with a Claude Code-native adapter.

## 2. Goals

- Run natively in Claude Code — no VS Code, no Copilot app.
- One install ships **both** surfaces: MCP tools (Claude calls them mid-conversation) and
  `/coach:*` slash commands (you invoke them directly).
- Reuse upstream analytics **verbatim** (45 anti-pattern rules, context health, flow, code
  production, …) so the numbers match and no logic is reimplemented.
- Preserve the privacy stance: local-only, read-only, secret redaction at egress, zero telemetry.

### Non-goals (later)

Visual surfaces (timeline gantt, treemap, screenshot gallery, web dashboard), Learning-Center
quizzes / Achievements, and AI-assisted rule authoring (upstream `rule-compiler.ts`, VS Code-coupled).

## 3. Architecture

```
core/ (vendored, pure TS)        parsers · analyzers · formatters · 45 rule + 10 metric .md
        ▲
        │ formatX(analyzer, filter)  → plain JSON-able objects
mcp/server.ts                    MCP adapter (@modelcontextprotocol/sdk, stdio)
   ▲                   ▲
   │ tool call         │ tool call
commands/*.md       Claude (autonomous, mid-conversation)
(/coach:*)
```

**Single source of truth:** slash commands hold no analytics logic — they instruct Claude to
call the same MCP `coach_*` tools and format the result. The MCP server is the one place
analytics are produced.

## 4. Components

### 4.1 Vendored core (`core/`)

The whole upstream `src/core/**` is VS Code-free except one file (`rule-compiler.ts`, used only
by the editor UI and not reachable from `Analyzer`). So we vendor `src/core/**` wholesale
(minus `rule-compiler.ts` and tests) plus `src/mcp/formatters.ts` → ~63 `.ts` + 45 rule `.md`
+ 10 metric `.md`. The 45-rule anti-pattern detection runs headless via `detector-registry` +
`rule-parser.ts`. Upstream MIT headers are kept verbatim; `VENDOR.md` records the exact source commit.

### 4.2 MCP server (`mcp/`)

- `@modelcontextprotocol/sdk` (1.x **low-level `Server` API**) over **stdio**.
- `analyzer-cache.ts` lazily builds one cached `Analyzer` from `parseAllLogs(findLogsDirs())`
  — which already merges Claude Code, Codex, and OpenCode sessions in one call. `coach_reload`
  re-parses.
- `tool-defs.ts` exposes **12 tools** wrapping the pure formatters (`coach_summary`,
  `coach_activity`, `coach_credits`, `coach_codeProduction`, `coach_flow`, `coach_patterns`,
  `coach_insights`, `coach_wellbeing`, `coach_workflows`, `coach_harnessComparison`,
  `coach_sessions`, `coach_contextHealth`) + `coach_reload` = 13. Inputs are plain **JSON
  Schema** (no zod). When no dates are given, a **90-day default window** is injected.
- **Egress:** every result passes through `redactSecrets(JSON.stringify(...))` before reaching
  the model — mandatory, carried over from upstream.

### 4.3 Slash commands (`commands/`)

`/coach:summary`, `/coach:improve`, `/coach:compare`, `/coach:flow` — mirroring the four chat
commands upstream defined. Each is a markdown prompt telling Claude which `coach_*` tool(s) to
call and how to present the result concisely.

### 4.4 Packaging

- `.claude-plugin/plugin.json` (name `coach`) + `.claude-plugin/marketplace.json` (so the repo
  is its own marketplace) + `.mcp.json` registering the bundled server.
- **esbuild** bundles `mcp/server.ts` → a single committed `mcp/dist/server.mjs` (ESM), so the
  plugin runs with only `node`, no `npm install`.

## 5. The one non-obvious build hazard

`core/rule-loader.ts` loads the rule/metric markdown from disk via
`path.join(__dirname, 'rules'|'metrics')`. After bundling, `__dirname` becomes `mcp/dist/`, and
ESM `.mjs` doesn't even define `__dirname`. So the esbuild step **(a)** shims
`require`/`__filename`/`__dirname` in the banner and **(b)** copies `core/rules` + `core/metrics`
next to the bundle (asserting the copy is non-empty). Without this, anti-pattern detection would
silently load zero rules under the bundle.

## 6. Data flow

1. **Explicit:** `/coach:summary` → Claude calls `coach_summary` → `formatSummary(analyzer, filter)`
   → redacted JSON → Claude renders it.
2. **Autonomous:** you ask "how was my week?" → Claude picks the `coach_*` tools itself. Same path.

## 7. Privacy & safety

Local-only, read-only (never writes session files), secret redaction at the single egress point,
no telemetry, no network calls.

## 8. Testing

Vitest: vendored-core smoke (loads headless, no vscode), `tool-defs` (12 tools, 90-day default,
redaction), `analyzer-cache` (lazy + reload), and an **end-to-end** test that spawns the *bundled*
`server.mjs` via the MCP SDK `Client` over stdio. Acceptance gate: run the bundled server against
real `~/.claude` data and confirm `coach_summary` returns a real summary.

## 9. Licensing & attribution

MIT. Vendored files under `core/` retain their Microsoft copyright headers; `NOTICE` credits the
upstream project and authors; `VENDOR.md` pins the source commit. Not affiliated with, sponsored
by, or endorsed by Microsoft.
