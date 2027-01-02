import readline from 'node:readline';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { targetDir } from './skills.mjs';
import { commandTargetDir } from './commands.mjs';
import { PSTACK } from './pstack.mjs';
import { AGENTS_MD, planAgentsMd } from './agents-md.mjs';

// One entry per CLI the installer knows. `agents` is the shared .agents store;
// commands rendered as skills (the codex command target) go to that same store.
export const PROVIDERS = [
  { id: 'claude', label: 'Claude Code', hint: 'skills + commands', skillTarget: 'claude', commandTarget: 'claude' },
  { id: 'codex', label: 'Codex CLI', hint: 'skills + commands', skillTarget: 'codex', commandTarget: 'codex' },
  { id: 'opencode', label: 'OpenCode', hint: 'skills + commands', skillTarget: 'opencode', commandTarget: 'opencode' },
  { id: 'pi', label: 'Pi', hint: 'commands', skillTarget: null, commandTarget: 'pi' },
  { id: 'antigravity', label: 'Antigravity', hint: 'skills', skillTarget: 'antigravity', commandTarget: null },
  { id: 'agents', label: 'General (.agents)', hint: 'skills + commands', skillTarget: 'agents', commandTarget: 'codex' },
];

const PROVIDER_BY_ID = new Map(PROVIDERS.map((provider) => [provider.id, provider]));
const STYLE = { reset: '\x1b[0m', bold: '1', dim: '2', red: '31', green: '32', yellow: '33', cyan: '36', gray: '90' };

export function providerLabel(id) {
  return PROVIDER_BY_ID.get(id)?.label ?? id;
}

export function createInitialState(catalog, { scope = 'project', method = 'copy', overwrite = false, homerepo, root } = {}) {
  return {
    step: 'providers',
    providerCursor: 0,
    providers: Object.fromEntries(PROVIDERS.map((provider) => [provider.id, true])),
    items: [
      ...catalog.skills.map((skill) => ({ type: 'skill', name: skill.name, description: skill.description || '', selected: true })),
      ...catalog.commands.map((command) => ({ type: 'command', name: command.name, description: command.description || '', selected: true })),
      { type: 'integration', name: AGENTS_MD.name, description: AGENTS_MD.description, selected: false },
      { type: 'integration', name: PSTACK.name, description: PSTACK.description, selected: false },
    ],
    itemCursor: 0,
    scope,
    method,
    overwrite,
    homerepo,
    root,
    reviewScroll: 0,
    notice: '',
  };
}

function wrap(index, length) {
  return ((index % length) + length) % length;
}

function hasInstallableWork(state) {
  const providers = PROVIDERS.filter((provider) => state.providers[provider.id]);
  const hasSkill = state.items.some((item) => item.type === 'skill' && item.selected);
  const hasCommand = state.items.some((item) => item.type === 'command' && item.selected);
  const hasPstack = state.items.some((item) => item.type === 'integration' && item.name === PSTACK.name && item.selected)
    && providers.some((provider) => PSTACK.providers.includes(provider.id));
  const hasAgentsMd = state.items.some((item) => item.name === AGENTS_MD.name && item.type === 'integration' && item.selected);
  return hasAgentsMd || (hasSkill && providers.some((provider) => provider.skillTarget))
    || (hasCommand && providers.some((provider) => provider.commandTarget))
    || hasPstack;
}

export function handleKey(state, key, { pageSize = 10 } = {}) {
  const next = {
    ...state,
    providers: { ...state.providers },
    items: state.items.map((item) => ({ ...item })),
    notice: '',
  };
  if (key === 'ctrl+c' || key === 'q') return { state: next, result: { type: 'cancel' } };

  if (next.step === 'providers') {
    if (key === 'up' || key === 'k') next.providerCursor = wrap(next.providerCursor - 1, PROVIDERS.length);
    else if (key === 'down' || key === 'j') next.providerCursor = wrap(next.providerCursor + 1, PROVIDERS.length);
    else if (key === 'home') next.providerCursor = 0;
    else if (key === 'end') next.providerCursor = PROVIDERS.length - 1;
    else if (key === 'space') {
      const id = PROVIDERS[next.providerCursor].id;
      next.providers[id] = !next.providers[id];
    } else if (key === 'a') {
      const all = PROVIDERS.every((provider) => next.providers[provider.id]);
      for (const provider of PROVIDERS) next.providers[provider.id] = !all;
    } else if (key === 'enter' || key === 'tab') {
      if (PROVIDERS.some((provider) => next.providers[provider.id])) next.step = 'items';
      else next.notice = 'Select at least one provider.';
    }
    return { state: next };
  }

  if (next.step === 'items') {
    const count = next.items.length;
    const page = Math.max(1, pageSize);
    if (count === 0) return { state: next };
    if (key === 'up' || key === 'k') next.itemCursor = wrap(next.itemCursor - 1, count);
    else if (key === 'down' || key === 'j') next.itemCursor = wrap(next.itemCursor + 1, count);
    else if (key === 'pageup') next.itemCursor = Math.max(0, next.itemCursor - page);
    else if (key === 'pagedown') next.itemCursor = Math.min(count - 1, next.itemCursor + page);
    else if (key === 'home') next.itemCursor = 0;
    else if (key === 'end') next.itemCursor = count - 1;
    else if (key === 'space') {
      const item = next.items[next.itemCursor];
      item.selected = !item.selected;
    } else if (key === 's' || key === 'c' || key === 'a') {
      const types = key === 's' ? ['skill'] : key === 'c' ? ['command'] : ['skill', 'command', 'integration'];
      const group = next.items.filter((item) => types.includes(item.type));
      const all = group.every((item) => item.selected);
      for (const item of group) item.selected = !all;
    } else if (key === 'enter' || key === 'tab') {
      if (next.items.some((item) => item.selected)) next.step = 'review';
      else next.notice = 'Select at least one skill, command, or optional integration.';
    } else if (key === 'escape' || key === 'backspace') {
      next.step = 'providers';
    }
    return { state: next };
  }

  if (next.step === 'review') {
    // render wraps the offset, so it needs no bounds here.
    if (key === 'up' || key === 'k') next.reviewScroll -= 1;
    else if (key === 'down' || key === 'j') next.reviewScroll += 1;
    else if (key === 'pageup') next.reviewScroll -= pageSize;
    else if (key === 'pagedown') next.reviewScroll += pageSize;
    else if (key === 's') next.scope = next.scope === 'project' ? 'global' : 'project';
    else if (key === 'm') next.method = next.method === 'copy' ? 'link' : 'copy';
    else if (key === 'f') next.overwrite = !next.overwrite;
    else if (key === 'escape' || key === 'backspace') next.step = 'items';
    else if (key === 'enter' || key === 'tab') {
      if (hasInstallableWork(next)) return { state: next, result: { type: 'install' } };
      next.notice = 'Nothing to install: the selected providers take none of the selected items.';
    }
    return { state: next };
  }
  return { state: next };
}

function mergeProvider(entry, id) {
  if (!entry.providers.includes(id)) entry.providers.push(id);
}

// Pure plan for the current selection. Destinations are deduplicated by
// directory (codex, antigravity, and agents share project .agents/skills), and
// a command whose name matches a selected skill in the same directory is
// skipped because both would write <dir>/<name>/SKILL.md.
export function buildPlan(state, { cwd = process.cwd(), home = homedir() } = {}) {
  const global = state.scope === 'global';
  const options = { global, cwd, home };
  const link = state.method === 'link';
  const providers = PROVIDERS.filter((provider) => state.providers[provider.id]);
  const skillNames = state.items.filter((item) => item.type === 'skill' && item.selected).map((item) => item.name);
  const commandNames = state.items.filter((item) => item.type === 'command' && item.selected).map((item) => item.name);

  const skillByDir = new Map();
  for (const provider of providers) {
    if (!provider.skillTarget || skillNames.length === 0) continue;
    const dir = resolve(targetDir(provider.skillTarget, options));
    if (skillByDir.has(dir)) mergeProvider(skillByDir.get(dir), provider.id);
    else skillByDir.set(dir, { target: provider.skillTarget, dir, providers: [provider.id], implicit: false });
  }

  const commandByDir = new Map();
  for (const provider of providers) {
    if (!provider.commandTarget || commandNames.length === 0) continue;
    const dir = resolve(commandTargetDir(provider.commandTarget, options));
    if (commandByDir.has(dir)) mergeProvider(commandByDir.get(dir), provider.id);
    else commandByDir.set(dir, { target: provider.commandTarget, dir, providers: [provider.id], names: [...commandNames] });
  }

  const skillNameSet = new Set(skillNames);
  const skipped = [];
  for (const [dir, entry] of [...commandByDir]) {
    if (!skillByDir.has(dir)) continue;
    const kept = [];
    for (const name of entry.names) {
      if (skillNameSet.has(name)) {
        skipped.push({ name, type: 'command', dir, providers: [...entry.providers], reason: 'same name as a selected skill' });
      } else kept.push(name);
    }
    if (kept.length === 0) commandByDir.delete(dir);
    else entry.names = kept;
  }

  const canonicalDir = resolve(targetDir('agents', options));
  const linkNeeded = link && [...skillByDir.keys()].some((dir) => dir !== canonicalDir);
  if (linkNeeded && !skillByDir.has(canonicalDir)) {
    skillByDir.set(canonicalDir, { target: 'agents', dir: canonicalDir, providers: [], implicit: true });
  }
  const skillTargets = [...skillByDir.values()]
    .map((entry) => ({
      target: entry.target,
      dir: entry.dir,
      names: [...skillNames],
      providers: entry.providers,
      implicit: entry.implicit,
      canonical: entry.dir === canonicalDir,
      link: link && entry.dir !== canonicalDir,
    }))
    .sort((a, b) => Number(b.canonical) - Number(a.canonical));
  const commandTargets = [...commandByDir.values()].map((entry) => ({
    target: entry.target,
    dir: entry.dir,
    names: [...entry.names],
    providers: entry.providers,
  }));

  const pstackSelected = state.items.some((item) => item.type === 'integration' && item.name === PSTACK.name && item.selected);
  const integrations = pstackSelected
    ? providers
        .filter((provider) => PSTACK.providers.includes(provider.id))
        .map((provider) => ({
          name: PSTACK.name,
          provider: provider.id,
          plugin: PSTACK.plugin,
          scope: provider.id === 'claude' && !global ? 'project' : 'user',
        }))
    : [];
  const skippedIntegrations = pstackSelected && integrations.length === 0
    ? [{ name: PSTACK.name, reason: 'pstack TUI install needs Claude Code or Codex; see install/pstack.md for Cursor, OpenCode, and Antigravity' }]
    : [];

  const agentsMdSelected = state.items.some((item) => item.type === 'integration' && item.name === AGENTS_MD.name && item.selected);
  const agentsMd = agentsMdSelected
    ? planAgentsMd({
        providers: providers.map((provider) => provider.id),
        cwd,
        home,
        homerepo: state.homerepo,
        root: state.root,
        installedOnly: true,
      })
    : { ops: [], skipped: [] };

  return {
    agentsMdSelected,
    agentsMd: agentsMd.ops,
    agentsMdSkipped: agentsMd.skipped,
    global,
    scope: state.scope,
    method: state.method,
    overwrite: Boolean(state.overwrite),
    link,
    canonicalDir,
    skillTargets,
    commandTargets,
    integrations,
    skippedIntegrations,
    skipped,
    selectedSkillCount: skillNames.length,
    selectedCommandCount: commandNames.length,
    selectedIntegrationCount: Number(pstackSelected) + Number(agentsMdSelected),
  };
}

function paint(code, text) {
  return `\x1b[${code}m${text}${STYLE.reset}`;
}

function stripAnsi(text) {
  return text.replace(/\x1b\[[0-9;]*m/g, '');
}

function truncate(text, width) {
  if (width <= 0) return '';
  if (text.length <= width) return text;
  return `${text.slice(0, Math.max(0, width - 1))}…`;
}

function pad(text, width) {
  return truncate(text, width).padEnd(width);
}

function displayPath(dir, { cwd, home }) {
  const norm = dir.replace(/\\/g, '/');
  const projectBase = resolve(cwd).replace(/\\/g, '/');
  const homeBase = resolve(home).replace(/\\/g, '/');
  if (norm === projectBase || norm.startsWith(`${projectBase}/`)) return `.${norm.slice(projectBase.length)}`;
  if (norm === homeBase || norm.startsWith(`${homeBase}/`)) return `~${norm.slice(homeBase.length)}`;
  return norm;
}

function footerLine(text, cols) {
  return paint(STYLE.dim, truncate(text, Math.max(1, cols)));
}

function composeScreen(body, footer, cols, rows) {
  const maxBody = Math.max(1, rows - 2);
  const lines = body.slice(0, maxBody).map((line) => (stripAnsi(line).length > cols ? truncate(stripAnsi(line), cols) : line));
  while (lines.length < maxBody) lines.push('');
  lines.push(footerLine(footer, cols));
  return lines.join('\n');
}

function headerLines(cols) {
  return [
    `  ${paint(STYLE.bold, 'agentic-tools')}  ${paint(STYLE.dim, 'installer')}`,
    `  ${paint(STYLE.gray, '─'.repeat(Math.max(10, Math.min(cols - 4, 96))))}`,
    '',
  ];
}

function renderProviders(state, cols, rows) {
  const body = [
    ...headerLines(cols),
    `  ${paint(STYLE.bold, 'Step 1 of 3')}  ${paint(STYLE.dim, 'Providers')}`,
    `  ${paint(STYLE.dim, 'Choose where to install. Everything starts selected.')}`,
    '',
  ];
  PROVIDERS.forEach((provider, index) => {
    const cursor = index === state.providerCursor;
    const checked = Boolean(state.providers[provider.id]);
    const marker = cursor ? paint(`${STYLE.bold};${STYLE.cyan}`, '❯') : ' ';
    const box = checked ? paint(STYLE.green, '[x]') : paint(STYLE.gray, '[ ]');
    const label = pad(provider.label, 22);
    body.push(`  ${marker} ${box} ${cursor ? paint(STYLE.bold, label) : label} ${paint(STYLE.dim, provider.hint)}`);
  });
  if (state.notice) body.push('', `  ${paint(STYLE.yellow, state.notice)}`);
  return composeScreen(body, '↑/↓ move · space toggle · a all/none · enter next · q quit', cols, rows);
}

function renderItems(state, cols, rows) {
  const selectedSkills = state.items.filter((item) => item.type === 'skill' && item.selected).length;
  const totalSkills = state.items.filter((item) => item.type === 'skill').length;
  const selectedCommands = state.items.filter((item) => item.type === 'command' && item.selected).length;
  const totalCommands = state.items.filter((item) => item.type === 'command').length;
  const selectedIntegrations = state.items.filter((item) => item.type === 'integration' && item.selected).length;
  const totalIntegrations = state.items.filter((item) => item.type === 'integration').length;
  // Size the name column to the catalog so long vendored names stay readable;
  // narrow terminals trade name width for description width.
  const longestName = state.items.reduce((max, item) => Math.max(max, item.name.length), 0);
  const nameWidth = Math.min(Math.max(24, longestName), Math.max(12, cols - 17));
  const descriptionWidth = Math.max(8, cols - 8 - nameWidth - 1);
  const headerHeight = 6;
  const noticeLines = state.notice ? 2 : 0;

  const lines = [];
  let currentType = null;
  state.items.forEach((item, index) => {
    if (item.type !== currentType) {
      currentType = item.type;
      if (lines.length > 0) lines.push({ text: '' });
      const label = item.type === 'skill'
        ? `Skills  ${selectedSkills}/${totalSkills}`
        : item.type === 'command'
          ? `Commands  ${selectedCommands}/${totalCommands}`
          : `Optional  ${selectedIntegrations}/${totalIntegrations}`;
      lines.push({ text: `  ${paint(STYLE.bold, label)}` });
    }
    const cursor = index === state.itemCursor;
    const marker = cursor ? paint(`${STYLE.bold};${STYLE.cyan}`, '❯') : ' ';
    const box = item.selected ? paint(STYLE.green, '[x]') : paint(STYLE.gray, '[ ]');
    const name = pad(item.name, nameWidth);
    const description = paint(STYLE.dim, truncate(item.description, descriptionWidth));
    lines.push({
      text: `  ${marker} ${box} ${cursor ? paint(STYLE.bold, name) : name} ${description}`,
      itemIndex: index,
    });
  });

  const available = Math.max(1, rows - 2 - headerHeight - noticeLines);
  let start = 0;
  if (lines.length > available) {
    const cursorLine = lines.findIndex((line) => line.itemIndex === state.itemCursor);
    start = Math.max(0, Math.min(lines.length - available, cursorLine - Math.floor(available / 2)));
  }
  const visible = lines.slice(start, start + available);
  const visibleItems = visible.map((line) => line.itemIndex).filter((index) => index !== undefined);
  const range = visibleItems.length > 0
    ? `items ${visibleItems[0] + 1}-${visibleItems[visibleItems.length - 1] + 1} of ${state.items.length}`
    : '';
  const stepPlain = '  Step 2 of 3  Skills & commands';
  const gap = cols - stepPlain.length - range.length;
  const stepLine = gap >= 2
    ? `  ${paint(STYLE.bold, 'Step 2 of 3')}  ${paint(STYLE.dim, 'Skills & commands')}${' '.repeat(gap)}${paint(STYLE.dim, range)}`
    : stepPlain;
  const header = [
    ...headerLines(cols),
    stepLine,
    `  ${paint(STYLE.dim, 'Skills and commands start selected. Space toggles one, s/c toggles a group.')}`,
    '',
  ];
  const body = [...header, ...visible.map((line) => line.text)];
  if (state.notice) body.push('', `  ${paint(STYLE.yellow, state.notice)}`);
  return composeScreen(
    body,
    '↑↓ PgUp/PgDn · space toggle · s skills · c commands · a all/none · enter next · esc back · q quit',
    cols,
    rows,
  );
}

function optionLine(key, label, value, detail) {
  return `  ${paint(STYLE.cyan, `[${key}]`)} ${pad(label, 9)} ${paint(STYLE.bold, value)}${detail ? `  ${paint(STYLE.dim, detail)}` : ''}`;
}

function renderReview(state, cols, rows, ctx) {
  const plan = buildPlan(state, ctx);
  const body = [
    ...headerLines(cols),
    `  ${paint(STYLE.bold, 'Step 3 of 3')}  ${paint(STYLE.dim, 'Review')}`,
    '',
    optionLine('s', 'Scope', state.scope === 'global' ? 'Global' : 'Project', state.scope === 'global' ? '(home directories)' : '(directories in the current project)'),
    optionLine('m', 'Skills', state.method === 'link' ? 'Link' : 'Copy', state.method === 'link' ? '(links point into the shared .agents store)' : '(independent copies)'),
    optionLine('f', 'Existing', state.overwrite ? 'Overwrite' : 'Skip', state.overwrite ? '(--force)' : '(refuse existing destinations)'),
    '',
  ];
  // Listed first: these files can be outside the project, whatever the scope.
  if (plan.agentsMdSelected) {
    body.push(`  ${paint(STYLE.bold, 'agents.md')}  ${paint(STYLE.dim, 'adds a section to these files; scope does not apply')}`);
    for (const entry of plan.agentsMd) body.push(`    ${pad(entry.tier, 9)} ${displayPath(entry.path, ctx)}`);
    for (const reason of plan.agentsMdSkipped) body.push(`    ${paint(STYLE.yellow, `skipped ${reason}`)}`);
    body.push('');
  }
  body.push(`  ${paint(STYLE.bold, `Skills  ${plan.selectedSkillCount} selected`)}`);
  if (plan.skillTargets.length === 0) body.push(`    ${paint(STYLE.dim, 'none for the selected providers')}`);
  for (const entry of plan.skillTargets) {
    const who = entry.implicit ? 'Shared .agents store' : entry.providers.map(providerLabel).join(', ');
    const mode = entry.link ? 'link' : entry.canonical ? 'copy (link target)' : 'copy';
    body.push(`    ${pad(who, 30)} ${paint(entry.link ? STYLE.cyan : STYLE.green, pad(mode, 19))} ${paint(STYLE.dim, displayPath(entry.dir, ctx))}`);
  }
  body.push('', `  ${paint(STYLE.bold, `Commands  ${plan.selectedCommandCount} selected`)}`);
  if (plan.commandTargets.length === 0) body.push(`    ${paint(STYLE.dim, 'none for the selected providers')}`);
  for (const entry of plan.commandTargets) {
    const who = entry.providers.map(providerLabel).join(', ');
    body.push(`    ${pad(who, 30)} ${paint(STYLE.green, pad('copy', 19))} ${paint(STYLE.dim, displayPath(entry.dir, ctx))}`);
  }
  for (const skip of plan.skipped) {
    const who = skip.providers.map(providerLabel).join(', ');
    body.push(`    ${paint(STYLE.yellow, `skipped ${skip.name}`)} ${paint(STYLE.dim, `for ${who} (${skip.reason})`)}`);
  }
  body.push('', `  ${paint(STYLE.bold, `Optional  ${plan.selectedIntegrationCount} selected`)}`);
  if (plan.integrations.length === 0 && plan.skippedIntegrations.length === 0) {
    body.push(`    ${paint(STYLE.dim, 'none')}`);
  }
  for (const entry of plan.integrations) {
    body.push(
      `    ${pad(providerLabel(entry.provider), 30)} ${paint(STYLE.green, pad('plugin install', 19))} ${paint(STYLE.dim, `${entry.plugin} (${entry.scope} scope)`)}`,
    );
  }
  for (const skip of plan.skippedIntegrations) {
    body.push(`    ${paint(STYLE.yellow, `skipped ${skip.name}`)} ${paint(STYLE.dim, `(${skip.reason})`)}`);
  }
  if (state.notice) body.push('', `  ${paint(STYLE.yellow, state.notice)}`);
  const maxBody = Math.max(1, rows - 2);
  let visible = body;
  if (body.length > maxBody) {
    const height = Math.max(1, maxBody - 1);
    const start = wrap(state.reviewScroll, body.length - height + 1);
    const hidden = body.length - height;
    visible = [...body.slice(start, start + height), `  ${paint(STYLE.yellow, `↑↓ scroll: ${hidden} more lines`)}`];
  }
  return composeScreen(visible, 's scope · m method · f overwrite · enter install · esc back · q quit', cols, rows);
}

export function render(state, { cols = 80, rows = 24, cwd = process.cwd(), home = homedir() } = {}) {
  const ctx = { cwd, home };
  if (state.step === 'items') return renderItems(state, cols, rows);
  if (state.step === 'review') return renderReview(state, cols, rows, ctx);
  return renderProviders(state, cols, rows);
}

function normalizeKey(str, key = {}) {
  if (key.ctrl && key.name === 'c') return 'ctrl+c';
  if (['up', 'down', 'pageup', 'pagedown', 'home', 'end'].includes(key.name)) return key.name;
  if (key.name === 'return' || key.name === 'enter') return 'enter';
  if (str === ' ' || key.name === 'space') return 'space';
  if (key.name === 'escape') return 'escape';
  if (key.name === 'backspace') return 'backspace';
  if (key.name === 'tab') return 'tab';
  if (typeof str === 'string' && /^[a-zA-Z]$/.test(str)) return str.toLowerCase();
  return undefined;
}

// Raw-mode driven loop. `input` and `output` are injectable so tests can feed
// keypresses through PassThrough streams; real stdin/stdout work the same way.
export function runInstallerTui({
  catalog,
  input = process.stdin,
  output = process.stdout,
  cwd = process.cwd(),
  home = homedir(),
  initial = {},
} = {}) {
  return new Promise((resolvePromise, rejectPromise) => {
    let state = createInitialState(catalog, initial);
    let closed = false;
    const ctx = { cwd, home };
    const size = () => ({ cols: output.columns || 80, rows: output.rows || 24 });
    const draw = () => {
      const { cols, rows } = size();
      output.write(`\x1b[H${render(state, { cols, rows, ...ctx })}\x1b[0J`);
    };
    const onResize = () => draw();
    const cleanup = () => {
      input.off('keypress', onKey);
      if (typeof output.off === 'function') output.off('resize', onResize);
      if (typeof input.setRawMode === 'function') input.setRawMode(false);
      if (typeof input.pause === 'function') input.pause();
      output.write('\x1b[?25h\x1b[?1049l');
    };
    const finish = (result) => {
      if (closed) return;
      closed = true;
      cleanup();
      resolvePromise(result);
    };
    const onKey = (str, key) => {
      const name = normalizeKey(str, key);
      if (!name) return;
      try {
        const { rows } = size();
        const handled = handleKey(state, name, { pageSize: Math.max(1, rows - 10) });
        state = handled.state;
        if (handled.result?.type === 'cancel') finish(null);
        else if (handled.result?.type === 'install') finish(state);
        else draw();
      } catch (error) {
        // Restore the terminal before the error is reported.
        closed = true;
        cleanup();
        rejectPromise(error);
      }
    };
    try {
      readline.emitKeypressEvents(input);
      if (typeof input.setRawMode === 'function') input.setRawMode(true);
      if (typeof input.resume === 'function') input.resume();
      input.on('keypress', onKey);
      if (typeof output.on === 'function') output.on('resize', onResize);
      output.write('\x1b[?1049h\x1b[?25l');
      draw();
    } catch (error) {
      cleanup();
      rejectPromise(error);
    }
  });
}
