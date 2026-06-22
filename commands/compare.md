---
description: Compare your AI coding tools side-by-side (sessions, LOC, models, cancel rates)
argument-hint: "[from YYYY-MM-DD] [to YYYY-MM-DD]"
---

Call the `coach_harnessComparison` tool from the AI Engineering Coach MCP server. Pass any ISO dates in `$ARGUMENTS` as `fromDate` / `toDate`; otherwise use the 90-day default.

Present a compact comparison table across the user's harnesses (Claude Code, Codex, OpenCode, VS Code/Copilot, …): sessions, requests, lines of code, top models, and cancel rate. Then add a 2–3 sentence read on where each tool is serving the user best.
