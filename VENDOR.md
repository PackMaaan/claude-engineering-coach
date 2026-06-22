# Vendored code

`core/` is copied from the upstream project:

- Source: https://github.com/microsoft/ai-engineering-coach
- Upstream commit: `c2eb1e519461f7ddad85155a395e756460b9f9ce`
- Vendored on: 2026-06-22
- What: all of `src/core/**` (excluding `rule-compiler.ts`, `*.test.ts`, `*.bench.ts`)
  plus `src/mcp/formatters.ts` (moved to `core/formatters.ts`, imports patched).

To re-sync, re-run the copy steps in Task 2 of the implementation plan against a
newer upstream commit, then re-apply the `core/formatters.ts` import patch and rebuild.
