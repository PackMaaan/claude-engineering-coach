---
description: Personalized improvement recommendations from your anti-patterns and insights
argument-hint: "[from YYYY-MM-DD] [to YYYY-MM-DD]"
---

Call the `coach_patterns` tool, then the `coach_insights` tool, from the AI Engineering Coach MCP server. Pass any ISO dates in `$ARGUMENTS` as `fromDate` / `toDate`; otherwise use the 90-day default.

Synthesize the two results into a prioritized action list:
- Top 3–5 concrete, specific changes the user should make, ordered by impact.
- For each: the evidence (which metric/anti-pattern triggered it) and an example of the better behavior.
- Keep it actionable and short. No generic advice — tie every point to the user's actual data.
