import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The plugin manifest surface (.mcp.json, commands/) is what Claude Code
 * actually loads — a malformed entry fails silently at plugin-install time,
 * far from any stack trace. These tests are the loud version.
 */

const root = fileURLToPath(new URL('..', import.meta.url));

type ServerDef = { command: string; args: string[] };

const readServers = (): Record<string, ServerDef> =>
  JSON.parse(readFileSync(join(root, '.mcp.json'), 'utf8')).mcpServers;

describe('.mcp.json', () => {
  it('parses and every server is well-formed', () => {
    const servers = readServers();
    expect(Object.keys(servers).length).toBeGreaterThan(0);
    for (const [name, def] of Object.entries(servers)) {
      expect(typeof def.command, `${name}.command`).toBe('string');
      expect(def.command.length, `${name}.command`).toBeGreaterThan(0);
      expect(Array.isArray(def.args), `${name}.args`).toBe(true);
      for (const arg of def.args) expect(typeof arg).toBe('string');
    }
  });

  it('registers the coach server from the plugin root', () => {
    const servers = readServers();
    expect(servers.coach.args.join(' ')).toContain('${CLAUDE_PLUGIN_ROOT}');
  });

  it('registers the agentmemory server', () => {
    const servers = readServers();
    expect(servers.agentmemory.command).toBe('npx');
    expect(servers.agentmemory.args).toContain('@agentmemory/mcp');
  });
});

describe('commands/', () => {
  it('every command carries frontmatter with a description', () => {
    const files = readdirSync(join(root, 'commands')).filter((f) => f.endsWith('.md'));
    expect(files.length).toBeGreaterThanOrEqual(5);
    for (const f of files) {
      const text = readFileSync(join(root, 'commands', f), 'utf8');
      expect(text.startsWith('---\n'), `${f} frontmatter`).toBe(true);
      expect(text, `${f} description`).toMatch(/\ndescription:\s*\S/);
    }
  });
});
