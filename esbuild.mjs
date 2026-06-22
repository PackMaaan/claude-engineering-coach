import { build } from 'esbuild';
import { cpSync, readdirSync } from 'node:fs';

// Bundle the server. The banner shims require/__filename/__dirname: output is
// ESM (.mjs, for the ESM-only MCP SDK) but the vendored core uses CommonJS-style
// globals — crucially core/rule-loader.ts reads its rule & metric markdown via
// path.join(__dirname, 'rules'|'metrics').
await build({
  entryPoints: ['mcp/server.ts'],
  outfile: 'mcp/dist/server.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node18',
  banner: {
    js: [
      "import { createRequire as __crq } from 'node:module';",
      "import { fileURLToPath as __ftu } from 'node:url';",
      "import { dirname as __drn } from 'node:path';",
      "const require = __crq(import.meta.url);",
      "const __filename = __ftu(import.meta.url);",
      "const __dirname = __drn(__filename);",
    ].join('\n'),
  },
  logLevel: 'info',
});

// After bundling, every vendored module's __dirname === mcp/dist. rule-loader
// resolves built-in rules/metrics via path.join(__dirname, 'rules'|'metrics'),
// so the markdown assets MUST sit next to the bundle. Copy + assert non-empty.
cpSync('core/rules', 'mcp/dist/rules', { recursive: true });
cpSync('core/metrics', 'mcp/dist/metrics', { recursive: true });
const ruleCount = readdirSync('mcp/dist/rules').filter((f) => f.endsWith('.md')).length;
const metricCount = readdirSync('mcp/dist/metrics').filter((f) => f.endsWith('.md')).length;
if (ruleCount === 0 || metricCount === 0) {
  throw new Error(`asset copy failed: rules=${ruleCount}, metrics=${metricCount}`);
}
console.log(`built mcp/dist/server.mjs (+${ruleCount} rules, +${metricCount} metrics)`);
