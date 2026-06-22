---
description: Quick summary of your AI coding usage (sessions, output, top anti-patterns)
argument-hint: "[from YYYY-MM-DD] [to YYYY-MM-DD]"
---

Call the `coach_summary` tool from the AI Engineering Coach MCP server to fetch the user's usage summary.

- If `$ARGUMENTS` contains one or two ISO dates, pass them as `fromDate` / `toDate`. Otherwise let the tool default to the last 90 days.
- Then present, concisely and terminal-friendly:
  1. Total sessions and the per-harness breakdown (highlight **Claude Code**).
  2. AI vs human lines of code.
  3. The top 3 anti-patterns, each with one concrete improvement.

End with a one-line suggestion to run `/coach:improve` for detail.
