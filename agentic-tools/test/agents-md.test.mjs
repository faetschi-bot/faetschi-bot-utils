import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyAgentsMd, defaultHomerepo, planAgentsMd } from '../lib/agents-md.mjs';

const bin = fileURLToPath(new URL('../bin/agentic-tools.mjs', import.meta.url));
const read = (path) => readFileSync(path, 'utf8');

function layout() {
  const home = mkdtempSync(join(tmpdir(), 'agents-md-'));
  const homerepo = join(home, 'repos');
  const project = join(homerepo, 'app');
  mkdirSync(join(project, '.git'), { recursive: true });
  return { home, homerepo, project };
}

const plan = ({ home, homerepo, project }, extra = {}) =>
  planAgentsMd({ providers: ['claude', 'codex', 'opencode'], cwd: project, home, homerepo, env: {}, ...extra });

test('creates three layers, keeps existing content, and is idempotent', () => {
  const dirs = layout();
  writeFileSync(join(dirs.project, 'AGENTS.md'), '# Mine\n');
  applyAgentsMd(plan(dirs));
  const project = read(join(dirs.project, 'AGENTS.md'));
  assert.match(project, /NOTES\.md/);
  assert.ok(project.endsWith('\n\n# Mine\n'));
  assert.match(read(join(dirs.homerepo, 'AGENTS.md')), /## Homerepo/);
  assert.ok(read(join(dirs.home, '.codex', 'AGENTS.md')).includes(dirs.homerepo));
  // No CLAUDE.md applies, so none is created next to AGENTS.md.
  assert.equal(existsSync(join(dirs.project, 'CLAUDE.md')), false);
  assert.ok(applyAgentsMd(plan(dirs)).every((result) => result.action === 'unchanged'));
  assert.equal(read(join(dirs.project, 'AGENTS.md')), project);
});

test('force replaces only the marked section', () => {
  const dirs = layout();
  const file = join(dirs.project, 'AGENTS.md');
  applyAgentsMd(plan(dirs, { tiers: ['project'] }));
  writeFileSync(file, `top\n${read(file).replace('Keep it short.', 'edited')}bottom\n`);
  assert.equal(applyAgentsMd(plan(dirs, { tiers: ['project'] }))[0].action, 'outdated');
  applyAgentsMd(plan(dirs, { tiers: ['project'] }), { force: true });
  assert.match(read(file), /^top\n[\s\S]*Keep it short\.[\s\S]*bottom\n$/);
});

test('imports AGENTS.md when a CLAUDE.md would hide it from Claude Code', () => {
  const dirs = layout();
  writeFileSync(join(dirs.homerepo, 'CLAUDE.md'), 'homerepo rules\n');
  applyAgentsMd(plan(dirs));
  assert.match(read(join(dirs.homerepo, 'CLAUDE.md')), /@AGENTS\.md[\s\S]*homerepo rules/);
  assert.match(read(join(dirs.homerepo, 'AGENTS.md')), /Also read the `CLAUDE\.md`/);
  assert.match(read(join(dirs.project, 'CLAUDE.md')), /@AGENTS\.md/);
});

test('default homerepo follows a worktree back to the main checkout', () => {
  const { homerepo, project, home } = layout();
  const worktree = join(home, 'worktrees', 'x');
  mkdirSync(worktree, { recursive: true });
  writeFileSync(join(worktree, '.git'), `gitdir: ${join(project, '.git', 'worktrees', 'x')}\n`);
  assert.equal(defaultHomerepo(project), homerepo);
  assert.equal(defaultHomerepo(worktree), homerepo);
});

test('install --agents-md --dry-run writes nothing and skips an unnamed homerepo', () => {
  const { home, project } = layout();
  const env = { ...process.env, HOME: home, USERPROFILE: home, CLAUDE_CONFIG_DIR: '', CODEX_HOME: '' };
  const run = (...args) => spawnSync(process.execPath, [bin, 'install', '--agents-md', ...args], { cwd: project, env, encoding: 'utf8' });
  const dry = run('--dry-run');
  assert.equal(dry.status, 0, dry.stderr);
  assert.match(dry.stdout, /skipped homerepo layer/);
  assert.equal(existsSync(join(project, 'AGENTS.md')), false);
  assert.equal(run('--tier', 'homerepo').status, 2);
});
