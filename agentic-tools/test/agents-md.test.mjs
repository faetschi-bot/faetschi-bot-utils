import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { applyAgentsMd, defaultHomerepo, planAgentsMd, removeAgentsMd } from '../lib/agents-md.mjs';
import { createInitialState, handleKey, render, runInstallerTui } from '../lib/tui.mjs';

const bin = fileURLToPath(new URL('../bin/agentic-tools.mjs', import.meta.url));
const read = (path) => readFileSync(path, 'utf8');
const PROVIDERS = ['claude', 'codex', 'opencode', 'pi'];

function layout() {
  const home = mkdtempSync(join(tmpdir(), 'agents-md-'));
  const homerepo = join(home, 'repos');
  const project = join(homerepo, 'app');
  mkdirSync(join(project, '.git'), { recursive: true });
  return { home, homerepo, project };
}

const options = ({ home, homerepo, project }, extra) => ({ providers: PROVIDERS, cwd: project, home, homerepo, env: {}, ...extra });
const plan = (dirs, extra) => planAgentsMd(options(dirs, extra)).ops;
const install = (dirs, extra, apply) => applyAgentsMd(plan(dirs, extra), apply);

test('creates three layers, keeps existing content, and is idempotent', () => {
  const dirs = layout();
  writeFileSync(join(dirs.project, 'AGENTS.md'), '# Mine\n');
  install(dirs);
  const project = read(join(dirs.project, 'AGENTS.md'));
  assert.match(project, /NOTES\.md/);
  assert.ok(project.endsWith('\n\n# Mine\n'));
  assert.match(read(join(dirs.homerepo, 'AGENTS.md')), /## Homerepo/);
  assert.match(read(join(dirs.home, '.codex', 'AGENTS.md')), /The homerepo is `~[\\/]repos`/);
  // No CLAUDE.md applies, so none is created next to AGENTS.md.
  assert.equal(existsSync(join(dirs.project, 'CLAUDE.md')), false);
  assert.ok(install(dirs).every((result) => result.action === 'unchanged'));
  assert.equal(read(join(dirs.project, 'AGENTS.md')), project);
});

test('force replaces only the marked section', () => {
  const dirs = layout();
  const file = join(dirs.project, 'AGENTS.md');
  const only = { tiers: ['project'] };
  install(dirs, only);
  writeFileSync(file, `top\n${read(file).replace('Keep it short.', 'edited')}bottom\n`);
  assert.equal(install(dirs, only)[0].action, 'outdated');
  install(dirs, only, { force: true });
  assert.match(read(file), /^top\n[\s\S]*Keep it short\.[\s\S]*bottom\n$/);
});

test('imports AGENTS.md when a CLAUDE.md would hide it, and force keeps the fallback lines', () => {
  const dirs = layout();
  mkdirSync(join(dirs.home, '.claude'), { recursive: true });
  writeFileSync(join(dirs.home, '.claude', 'CLAUDE.md'), 'my global rules\n');
  mkdirSync(join(dirs.home, '.pi', 'agent'), { recursive: true });
  writeFileSync(join(dirs.home, '.pi', 'agent', 'CLAUDE.md'), 'my pi rules\n');
  writeFileSync(join(dirs.homerepo, 'CLAUDE.md'), 'homerepo rules\n');
  install(dirs);
  assert.match(read(join(dirs.homerepo, 'CLAUDE.md')), /@AGENTS\.md[\s\S]*homerepo rules/);
  assert.match(read(join(dirs.project, 'CLAUDE.md')), /@AGENTS\.md/);
  assert.ok(install(dirs, {}, { force: true }).every((result) => result.action === 'unchanged'));
  assert.match(read(join(dirs.homerepo, 'AGENTS.md')), /Also read `CLAUDE\.md`/);
  assert.match(read(join(dirs.home, '.config', 'opencode', 'AGENTS.md')), /Also read `~[\\/]\.claude[\\/]CLAUDE\.md`/);
  assert.match(read(join(dirs.home, '.pi', 'agent', 'AGENTS.md')), /Also read `~[\\/]\.pi[\\/]agent[\\/]CLAUDE\.md`/);
});

test('a CLAUDE.md symlinked to AGENTS.md survives force', { skip: process.platform === 'win32' }, () => {
  const dirs = layout();
  const agents = join(dirs.project, 'AGENTS.md');
  writeFileSync(agents, 'mine\n');
  symlinkSync('AGENTS.md', join(dirs.project, 'CLAUDE.md'));
  install(dirs, { tiers: ['project'] });
  const first = read(agents);
  install(dirs, { tiers: ['project'] }, { force: true });
  assert.equal(read(agents), first);
  assert.match(first, /NOTES\.md/);
});

test('the homerepo pointer is kept when no homerepo is named', () => {
  const dirs = layout();
  const file = join(dirs.home, '.codex', 'AGENTS.md');
  install(dirs, { tiers: ['global'] });
  assert.match(read(file), /The homerepo is/);
  install(dirs, { homerepo: undefined, tiers: ['global'] }, { force: true });
  assert.match(read(file), /The homerepo is/);
});

test('respects frontmatter, override files, and a personal CLAUDE.local.md', () => {
  const dirs = layout();
  const agents = join(dirs.project, 'AGENTS.md');
  writeFileSync(agents, '---\nalways: true\n---\nmine\n');
  writeFileSync(join(dirs.project, 'AGENTS.override.md'), 'override\n');
  writeFileSync(join(dirs.project, 'CLAUDE.local.md'), 'See `@AGENTS.md` for more.\n');
  install(dirs, { tiers: ['project'] });
  assert.ok(read(agents).startsWith('---\nalways: true\n---\n<!-- agentic-tools'));
  assert.match(read(join(dirs.project, 'AGENTS.override.md')), /NOTES\.md/);
  assert.match(read(join(dirs.project, 'CLAUDE.local.md')), /^<!--[^\n]*\n@AGENTS\.md/);
  assert.equal(existsSync(join(dirs.project, 'CLAUDE.md')), false);
});

test('remove restores existing files and deletes the ones it created', () => {
  const dirs = layout();
  const agents = join(dirs.project, 'AGENTS.md');
  const original = '---\na: 1\n---\n\n# Mine\n';
  writeFileSync(agents, original);
  writeFileSync(join(dirs.project, 'CLAUDE.md'), 'claude rules\n');
  install(dirs);
  removeAgentsMd(options(dirs));
  assert.equal(read(agents), original);
  assert.equal(read(join(dirs.project, 'CLAUDE.md')), 'claude rules\n');
  assert.equal(existsSync(join(dirs.homerepo, 'AGENTS.md')), false);
  assert.equal(existsSync(join(dirs.home, '.codex', 'AGENTS.md')), false);
});

test('remove takes both sections out of a file that holds two layers', () => {
  const dirs = layout();
  const agents = join(dirs.homerepo, 'AGENTS.md');
  writeFileSync(agents, 'mine\n');
  mkdirSync(join(dirs.homerepo, '.git'));
  const here = { ...dirs, project: dirs.homerepo };
  install(here, { homerepo: undefined, tiers: ['project'] });
  install(here, { tiers: ['homerepo'] });
  removeAgentsMd(options(here, { tiers: ['homerepo', 'project'] }));
  assert.equal(read(agents), 'mine\n');
});

test('a missing end marker stops the run before any write', () => {
  const dirs = layout();
  writeFileSync(join(dirs.project, 'AGENTS.md'), '<!-- agentic-tools:agents-md:project start -->\n');
  assert.throws(() => install(dirs), /no end marker/);
  assert.equal(existsSync(join(dirs.homerepo, 'AGENTS.md')), false);
});

test('installedOnly skips agents without a config folder', () => {
  const dirs = layout();
  mkdirSync(join(dirs.home, '.codex'));
  const result = planAgentsMd(options(dirs, { tiers: ['global'], installedOnly: true }));
  assert.deepEqual(result.ops.map((op) => op.path), [join(dirs.home, '.codex', 'AGENTS.md')]);
  assert.equal(result.skipped.length, 3);
});

test('default homerepo follows worktrees and submodules, and never guesses home', () => {
  const { home, homerepo, project } = layout();
  const linked = (gitdir) => {
    const dir = mkdtempSync(join(home, 'wt-'));
    writeFileSync(join(dir, '.git'), `gitdir: ${gitdir}\n`);
    return dir;
  };
  assert.equal(defaultHomerepo(project, home), homerepo);
  assert.equal(defaultHomerepo(linked(join(project, '.git', 'worktrees', 'x')), home), homerepo);
  assert.equal(defaultHomerepo(linked(join(homerepo, 'bare.git', 'worktrees', 'x')), home), homerepo);
  assert.equal(defaultHomerepo(linked(join(project, '.git', 'modules', 'lib')), home), homerepo);
  assert.equal(defaultHomerepo(homerepo, home), undefined);
  mkdirSync(join(home, 'solo', '.git'), { recursive: true });
  assert.equal(defaultHomerepo(join(home, 'solo'), home), undefined);
});

function reviewState(homerepo) {
  let state = createInitialState({ skills: [], commands: [] }, { homerepo });
  state.items.find((item) => item.name === 'agents.md').selected = true;
  for (const key of ['enter', 'enter']) state = handleKey(state, key).state;
  return state;
}

test('review lists the agents.md files first and scrolls on a short terminal', () => {
  const dirs = layout();
  for (const dir of ['.claude', '.codex']) mkdirSync(join(dirs.home, dir));
  const ctx = { cwd: dirs.project, home: dirs.home, cols: 80 };
  const state = reviewState(dirs.homerepo);
  const text = render(state, { ...ctx, rows: 24 }).replace(/\x1b\[[0-9;]*m/g, '');
  assert.match(text, /global +~[\\/]\.codex[\\/]AGENTS\.md/);
  assert.match(text, /project +\.[\\/]AGENTS\.md/);
  assert.match(text, /more lines/);
  const scrolled = render(handleKey(state, 'down').state, { ...ctx, rows: 24 });
  assert.notEqual(scrolled, render(state, { ...ctx, rows: 24 }));
});

test('an error while drawing restores the terminal', async () => {
  const input = new PassThrough();
  input.setRawMode = () => {};
  const output = new PassThrough();
  let written = '';
  output.on('data', (chunk) => { written += chunk.toString(); });
  const dirs = layout();
  const pending = runInstallerTui({
    catalog: { skills: [], commands: [] },
    input,
    output,
    cwd: dirs.project,
    home: dirs.home,
    initial: { homerepo: '/' },
  });
  // Step 2: the last two rows are agents.md and pstack.
  input.write('\r\x1b[F\x1b[A \r');
  await assert.rejects(pending, /filesystem root/);
  assert.ok(written.endsWith('\x1b[?25h\x1b[?1049l'));
});

test('CLI: dry run writes nothing, remove works, and bad flags are refused', () => {
  const { home, project } = layout();
  mkdirSync(join(home, '.claude'));
  const env = { ...process.env, HOME: home, USERPROFILE: home, CLAUDE_CONFIG_DIR: '', CODEX_HOME: '', XDG_CONFIG_HOME: '', PI_CODING_AGENT_DIR: '' };
  const run = (...args) => spawnSync(process.execPath, [bin, 'install', ...args], { cwd: project, env, encoding: 'utf8' });
  const dry = run('--agents-md', '--dry-run');
  assert.equal(dry.status, 0, dry.stderr);
  assert.match(dry.stdout, /skipped homerepo layer/);
  assert.match(dry.stdout, /skipped global layer for codex/);
  assert.match(dry.stdout, /dry run: nothing written/);
  assert.equal(existsSync(join(project, 'AGENTS.md')), false);
  assert.equal(run('--agents-md', '--target', 'agents', '--target', 'claude').status, 0);
  assert.equal(run('--agents-md', '--remove').status, 0);
  assert.equal(existsSync(join(project, 'AGENTS.md')), false);
  assert.equal(run('--agents-md', '--tier', 'homerepo').status, 2);
  assert.equal(run('--agents-md', '--global', '--tier', 'project').status, 2);
  assert.equal(run('--remove', '--all').status, 2);
});
