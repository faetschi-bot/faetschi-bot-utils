import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { PassThrough } from 'node:stream';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROVIDERS, buildPlan, createInitialState, handleKey, render, runInstallerTui } from '../lib/tui.mjs';
import { listSkillDirs, parseFrontmatter, targetDir } from '../lib/skills.mjs';
import { commandTargetDir, listCommands } from '../lib/commands.mjs';

const bin = fileURLToPath(new URL('../bin/agentic-tools.mjs', import.meta.url));
const packageRoot = fileURLToPath(new URL('..', import.meta.url));

const catalog = {
  skills: [
    { name: 'alpha', description: 'First skill' },
    { name: 'shared', description: 'Shared name skill' },
  ],
  commands: [
    { name: 'beta', description: 'First command' },
    { name: 'shared', description: 'Shared name command' },
  ],
};

const cwd = '/work/app';
const home = '/home/dev';
const strip = (text) => text.replace(/\x1b\[[0-9;]*m/g, '');
const planDir = (target, options = {}) => resolve(targetDir(target, { cwd, home, ...options }));
const commandDir = (target, options = {}) => resolve(commandTargetDir(target, { cwd, home, ...options }));

function press(state, ...keys) {
  let result;
  for (const key of keys) {
    const handled = handleKey(state, key);
    state = handled.state;
    result = handled.result;
  }
  return { state, result };
}

function onlyProviders(state, ids) {
  return {
    ...state,
    providers: Object.fromEntries(PROVIDERS.map((provider) => [provider.id, ids.includes(provider.id)])),
  };
}

test('initial state selects every provider and every item except optional pstack', () => {
  const state = createInitialState(catalog);
  assert.equal(state.step, 'providers');
  assert.ok(PROVIDERS.every((provider) => state.providers[provider.id]));
  assert.deepEqual(state.items.map((item) => `${item.type}:${item.name}`), [
    'skill:alpha',
    'skill:shared',
    'command:beta',
    'command:shared',
    'integration:pstack',
  ]);
  assert.ok(state.items.filter((item) => item.type !== 'integration').every((item) => item.selected));
  assert.equal(state.items.find((item) => item.type === 'integration').selected, false);
  assert.equal(state.scope, 'project');
  assert.equal(state.method, 'copy');
  assert.equal(state.overwrite, false);
});

test('provider step toggles, selects all/none, and requires one provider', () => {
  let state = createInitialState(catalog);
  state = press(state, 'space').state;
  assert.equal(state.providers.claude, false);
  state = press(state, 'a').state;
  assert.ok(PROVIDERS.every((provider) => state.providers[provider.id]));
  state = press(state, 'a').state;
  assert.ok(PROVIDERS.every((provider) => !state.providers[provider.id]));
  const blocked = press(state, 'enter');
  assert.equal(blocked.state.step, 'providers');
  assert.match(blocked.state.notice, /at least one provider/);
  state = press(blocked.state, 'a', 'down', 'down', 'space').state;
  assert.equal(state.providerCursor, 2);
  assert.equal(state.providers.opencode, false);
  assert.equal(press(state, 'enter').state.step, 'items');
});

test('items step toggles single items and whole groups, and requires a selection', () => {
  let state = press(createInitialState(catalog), 'enter').state;
  state = press(state, 'space').state;
  assert.equal(state.items[0].selected, false);
  state = press(state, 's').state;
  assert.ok(state.items.filter((item) => item.type === 'skill').every((item) => item.selected));
  state = press(state, 's').state;
  assert.ok(state.items.filter((item) => item.type === 'skill').every((item) => !item.selected));
  assert.ok(state.items.filter((item) => item.type === 'command').every((item) => item.selected));
  state = press(state, 'c').state;
  const blocked = press(state, 'enter');
  assert.equal(blocked.state.step, 'items');
  assert.match(blocked.state.notice, /at least one skill, command, or optional integration/);
  state = press(blocked.state, 'a', 'enter').state;
  assert.equal(state.step, 'review');
  state = press(state, 'escape').state;
  assert.equal(state.step, 'items');
  assert.equal(press(state, 'escape').state.step, 'providers');
});

test('optional pstack starts off, toggles alone, and s/c leave it alone', () => {
  let state = press(createInitialState(catalog), 'enter', 'end').state;
  assert.equal(state.items[state.itemCursor].type, 'integration');
  const before = state.items.find((item) => item.type === 'integration').selected;
  state = press(state, 's', 'c').state;
  assert.equal(state.items.find((item) => item.type === 'integration').selected, before);
  state = press(state, 'a').state;
  assert.equal(state.items.find((item) => item.type === 'integration').selected, true);
  assert.ok(state.items.every((item) => item.selected));
  state = press(state, 'space').state;
  assert.equal(state.items.find((item) => item.type === 'integration').selected, false);
});

test('items step pages, jumps to ends, and clamps at the list bounds', () => {
  const big = {
    skills: Array.from({ length: 30 }, (_, index) => ({
      name: `skill-${String(index).padStart(2, '0')}`,
      description: 'Sample skill',
    })),
    commands: [],
  };
  let state = press(createInitialState(big), 'enter').state;
  const page = (key, size = 10) => { state = handleKey(state, key, { pageSize: size }).state; };
  page('pagedown');
  assert.equal(state.itemCursor, 10);
  page('pagedown');
  assert.equal(state.itemCursor, 20);
  page('pagedown');
  assert.equal(state.itemCursor, 30);
  page('pageup');
  assert.equal(state.itemCursor, 20);
  page('end');
  assert.equal(state.itemCursor, 30);
  page('home');
  assert.equal(state.itemCursor, 0);
  page('pageup');
  assert.equal(state.itemCursor, 0);
});

test('review toggles options and refuses a selection with no applicable work', () => {
  let state = press(createInitialState(catalog), 'enter', 'enter').state;
  state = press(state, 's', 'm', 'f').state;
  assert.equal(state.scope, 'global');
  assert.equal(state.method, 'link');
  assert.equal(state.overwrite, true);
  const install = press(state, 'enter');
  assert.equal(install.result?.type, 'install');
  assert.equal(press(state, 'escape').state.step, 'items');

  const piOnly = onlyProviders(createInitialState(catalog), ['pi']);
  for (const item of piOnly.items) item.selected = item.type === 'skill';
  piOnly.step = 'review';
  const blocked = press({ ...piOnly, items: piOnly.items.map((item) => ({ ...item })) }, 'enter');
  assert.equal(blocked.state.step, 'review');
  assert.equal(blocked.result, undefined);
  assert.match(blocked.state.notice, /Nothing to install/);
});

test('q and ctrl+c cancel from any step', () => {
  assert.equal(press(createInitialState(catalog), 'q').result?.type, 'cancel');
  assert.equal(press(createInitialState(catalog), 'ctrl+c').result?.type, 'cancel');
});

test('buildPlan dedupes destinations and skips colliding command names', () => {
  const state = createInitialState(catalog);
  const plan = buildPlan(state, { cwd, home });
  const agentSkills = planDir('agents');
  const byDir = new Map(plan.skillTargets.map((entry) => [entry.dir, entry]));
  assert.equal(plan.skillTargets.length, 3);
  assert.deepEqual(byDir.get(agentSkills).providers, ['codex', 'antigravity', 'agents']);
  assert.deepEqual(byDir.get(planDir('claude')).names, ['alpha', 'shared']);
  assert.ok(byDir.has(planDir('opencode')));

  const commandsByDir = new Map(plan.commandTargets.map((entry) => [entry.dir, entry]));
  assert.deepEqual(commandsByDir.get(agentSkills).providers, ['codex', 'agents']);
  assert.deepEqual(commandsByDir.get(agentSkills).names, ['beta']);
  assert.deepEqual(commandsByDir.get(commandDir('claude')).names, ['beta', 'shared']);
  assert.ok(commandsByDir.has(commandDir('pi')));
  assert.ok(commandsByDir.has(commandDir('opencode')));

  assert.equal(plan.skipped.length, 1);
  assert.equal(plan.skipped[0].name, 'shared');
  assert.deepEqual(plan.skipped[0].providers, ['codex', 'agents']);
  assert.equal(plan.skipped[0].dir, agentSkills);
});

test('buildPlan keeps a command when its same-named skill is deselected', () => {
  const state = createInitialState(catalog);
  state.items.find((item) => item.type === 'skill' && item.name === 'shared').selected = false;
  const plan = buildPlan(state, { cwd, home });
  const agentCommands = plan.commandTargets.find((entry) => entry.dir === planDir('agents'));
  assert.deepEqual(agentCommands.names, ['beta', 'shared']);
  assert.deepEqual(plan.skipped, []);
});

test('buildPlan adds the canonical agents store first when linking other providers', () => {
  const claudeOnly = onlyProviders(createInitialState(catalog), ['claude']);
  claudeOnly.method = 'link';
  const plan = buildPlan(claudeOnly, { cwd, home });
  assert.equal(plan.skillTargets.length, 2);
  assert.deepEqual(plan.skillTargets[0], {
    target: 'agents',
    dir: planDir('agents'),
    names: ['alpha', 'shared'],
    providers: [],
    implicit: true,
    canonical: true,
    link: false,
  });
  assert.equal(plan.skillTargets[1].link, true);
  assert.equal(plan.skillTargets[1].canonical, false);
  assert.deepEqual(plan.commandTargets.map((entry) => entry.target), ['claude']);

  const codexAndClaude = onlyProviders(createInitialState(catalog), ['claude', 'codex']);
  codexAndClaude.method = 'link';
  codexAndClaude.scope = 'global';
  const linked = buildPlan(codexAndClaude, { cwd, home });
  assert.equal(linked.skillTargets.length, 2);
  assert.equal(linked.skillTargets[0].canonical, true);
  assert.equal(linked.skillTargets[0].implicit, false);
  assert.deepEqual(linked.skillTargets[0].providers, ['codex']);
  assert.equal(linked.skillTargets[0].dir, planDir('agents', { global: true }));
  assert.equal(linked.skillTargets[1].link, true);
  assert.equal(linked.skillTargets[1].dir, planDir('claude', { global: true }));
});

test('buildPlan includes pstack for Claude Code and Codex and hints otherwise', () => {
  let state = press(createInitialState(catalog), 'enter', 'end', 'space').state;
  const plan = buildPlan(state, { cwd, home });
  assert.deepEqual(plan.integrations, [
    { name: 'pstack', provider: 'claude', plugin: 'pstack@cursor-plugins', scope: 'project' },
    { name: 'pstack', provider: 'codex', plugin: 'pstack@cursor-plugins', scope: 'user' },
  ]);
  assert.equal(plan.selectedIntegrationCount, 1);
  assert.deepEqual(plan.skippedIntegrations, []);

  const globalPlan = buildPlan({ ...state, scope: 'global' }, { cwd, home });
  assert.deepEqual(globalPlan.integrations, [
    { name: 'pstack', provider: 'claude', plugin: 'pstack@cursor-plugins', scope: 'user' },
    { name: 'pstack', provider: 'codex', plugin: 'pstack@cursor-plugins', scope: 'user' },
  ]);

  const opencodeOnly = onlyProviders(state, ['opencode']);
  const skippedPlan = buildPlan(opencodeOnly, { cwd, home });
  assert.deepEqual(skippedPlan.integrations, []);
  assert.equal(skippedPlan.selectedIntegrationCount, 1);
  assert.equal(skippedPlan.skippedIntegrations.length, 1);
  assert.match(skippedPlan.skippedIntegrations[0].reason, /Claude Code or Codex/);
  assert.match(skippedPlan.skippedIntegrations[0].reason, /install\/pstack\.md/);
});

test('review shows the pstack plugin targets and skips it without Claude Code or Codex', () => {
  const state = press(createInitialState(catalog), 'enter', 'end', 'space', 'enter').state;
  assert.equal(state.step, 'review');
  const review = strip(render(state, { cols: 110, rows: 40, cwd, home }));
  assert.match(review, /Optional  1 selected/);
  assert.match(review, /Claude Code\s+plugin install\s+pstack@cursor-plugins \(project scope\)/);
  assert.match(review, /Codex CLI\s+plugin install\s+pstack@cursor-plugins \(user scope\)/);

  const globalReview = strip(render({ ...state, scope: 'global' }, { cols: 110, rows: 40, cwd, home }));
  assert.match(globalReview, /Claude Code\s+plugin install\s+pstack@cursor-plugins \(user scope\)/);

  const opencodeOnly = onlyProviders(state, ['opencode']);
  for (const item of opencodeOnly.items) item.selected = item.type === 'integration';
  const skippedReview = strip(render(opencodeOnly, { cols: 120, rows: 40, cwd, home }));
  assert.match(skippedReview, /Optional  1 selected/);
  assert.match(skippedReview, /skipped pstack/);
  assert.match(skippedReview, /install\/pstack\.md/);
  const blocked = press({ ...opencodeOnly, items: opencodeOnly.items.map((item) => ({ ...item })) }, 'enter');
  assert.equal(blocked.state.step, 'review');
  assert.equal(blocked.result, undefined);
  assert.match(blocked.state.notice, /Nothing to install/);
});

test('review advances when pstack is the only selected item and Claude Code or Codex is selected', () => {
  for (const provider of ['claude', 'codex']) {
    const state = onlyProviders(createInitialState(catalog), [provider]);
    for (const item of state.items) item.selected = item.type === 'integration';
    state.step = 'review';
    const install = press(state, 'enter');
    assert.equal(install.result?.type, 'install');
  }
});

test('buildPlan copies without adding a canonical store when method is copy', () => {
  const claudeOnly = onlyProviders(createInitialState(catalog), ['claude']);
  const plan = buildPlan(claudeOnly, { cwd, home });
  assert.deepEqual(plan.skillTargets.map((entry) => entry.target), ['claude']);
  assert.equal(plan.skillTargets[0].link, false);
});

test('render draws all three screens and truncates to the terminal width', () => {
  const initial = createInitialState(catalog);
  const providers = strip(render(initial, { cols: 100, rows: 30, cwd, home }));
  assert.match(providers, /Step 1 of 3/);
  assert.match(providers, /Claude Code/);
  assert.match(providers, /General \(\.agents\)/);
  assert.match(providers, /\[x\]/);

  const items = strip(render(press(initial, 'enter').state, { cols: 100, rows: 30, cwd, home }));
  assert.match(items, /Step 2 of 3/);
  assert.match(items, /items 1-5 of 5/);
  assert.match(items, /Skills  2\/2/);
  assert.match(items, /Commands  2\/2/);
  assert.match(items, /Optional  0\/1/);
  assert.match(items, /\[ \] pstack/);
  assert.match(items, /alpha/);

  const reviewState = press(initial, 'enter', 'enter', 's', 'm').state;
  const review = strip(render(reviewState, { cols: 100, rows: 30, cwd, home }));
  assert.match(review, /Step 3 of 3/);
  assert.match(review, /Global/);
  assert.match(review, /Link/);
  assert.match(review, /copy \(link target\)/);
  assert.match(review, /~\/\.agents\/skills/);
  assert.match(review, /skipped shared/);
  assert.match(review, /Optional  0 selected/);

  const narrow = render(reviewState, { cols: 44, rows: 12, cwd, home });
  for (const line of strip(narrow).split('\n')) assert.ok(line.length <= 44, `line too wide: ${line}`);
});

function packageCatalog() {
  const describe = (file) => {
    try {
      return parseFrontmatter(readFileSync(file, 'utf8')).data.description || '';
    } catch {
      return '';
    }
  };
  return {
    skills: listSkillDirs(packageRoot).map((skill) => ({ name: skill.name, description: describe(skill.file) })),
    commands: listCommands(packageRoot).map((command) => ({ name: command.name, description: describe(command.file) })),
  };
}

test('render keeps every packaged skill and command name intact', () => {
  const catalog = packageCatalog();
  const total = catalog.skills.length + catalog.commands.length;
  const state = handleKey(createInitialState(catalog), 'enter').state;
  const text = strip(render(state, { cols: 120, rows: total + 20, cwd, home }));
  for (const item of [...catalog.skills, ...catalog.commands]) {
    assert.ok(new RegExp(`\\[x\\] ${item.name}(?=\\s)`).test(text), `name was truncated or missing: ${item.name}`);
  }
  assert.ok(text.includes(`Skills  ${catalog.skills.length}/${catalog.skills.length}`));
  assert.ok(text.includes(`Commands  ${catalog.commands.length}/${catalog.commands.length}`));
  assert.ok(text.includes('Optional  0/1'));
  assert.ok(text.includes('items 1-' + (total + 1) + ' of ' + (total + 1)));
});

test('items view reports the visible range and scrolls to the cursor', () => {
  const catalog = packageCatalog();
  const state = handleKey(createInitialState(catalog), 'enter').state;
  const first = strip(render(state, { cols: 100, rows: 30, cwd, home }));
  assert.match(first, /items 1-\d+ of \d+/);
  const last = strip(render({ ...state, itemCursor: state.items.length - 1 }, { cols: 100, rows: 30, cwd, home }));
  assert.match(last, new RegExp(`items \\d+-${state.items.length} of ${state.items.length}`));
});

test('runInstallerTui drives a full keypress flow and restores the terminal', async () => {
  const input = new PassThrough();
  input.setRawMode = () => {};
  const output = new PassThrough();
  output.columns = 100;
  output.rows = 40;
  let written = '';
  output.on('data', (chunk) => { written += chunk.toString(); });

  const pending = runInstallerTui({ catalog, input, output, cwd, home });
  input.write('\x1b[B \r\r\r');
  const state = await pending;
  assert.equal(state.step, 'review');
  assert.equal(state.providers.codex, false);
  assert.match(strip(written), /Step 1 of 3/);
  assert.match(strip(written), /Step 3 of 3/);
  assert.ok(written.includes('\x1b[?1049h'));
  assert.ok(written.endsWith('\x1b[?25h\x1b[?1049l'));
});

test('runInstallerTui resolves null when the user quits', async () => {
  const input = new PassThrough();
  input.setRawMode = () => {};
  const output = new PassThrough();
  output.columns = 80;
  output.rows = 24;
  const pending = runInstallerTui({ catalog, input, output, cwd, home });
  input.write('q');
  assert.equal(await pending, null);
});

test('bare install without a TTY keeps the scripting error', () => {
  const r = spawnSync(process.execPath, [bin, 'install', '--root', packageRoot], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /No skills selected/);
});

test('--help documents the interactive installer', () => {
  const r = spawnSync(process.execPath, [bin, '--help'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /interactive installer/);
});
