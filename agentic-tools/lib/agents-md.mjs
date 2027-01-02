import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { entryExists } from './skills.mjs';

export const AGENTS_MD = { name: 'agents.md', description: 'Layered AGENTS.md: global, homerepo, project; shared NOTES.md memory' };
export const TIERS = ['global', 'homerepo', 'project'];
export const AGENTS_MD_DIR = 'agents-md';

const PACKAGE_ROOT = fileURLToPath(new URL('..', import.meta.url));
const POINTER = 'The homerepo is ';
const ALSO_READ = 'Also read ';
const OWN_BLOCKS = /<!-- agentic-tools:agents-md:(\w+) start -->[\s\S]*?<!-- agentic-tools:agents-md:\1 end -->/g;
// A byte order mark and YAML frontmatter must stay at the top of a file.
const HEAD = /^\uFEFF?(?:---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$))?/;

// Only these agents document a user-global instruction file.
export const GLOBAL_FILES = {
  claude: (home, env) => join(env.CLAUDE_CONFIG_DIR || join(home, '.claude'), 'CLAUDE.md'),
  codex: (home, env) => {
    const dir = env.CODEX_HOME || join(home, '.codex');
    // Codex ignores AGENTS.md when an override file sits next to it.
    const override = join(dir, 'AGENTS.override.md');
    return existsSync(override) ? override : join(dir, 'AGENTS.md');
  },
  opencode: (home, env) => join(env.XDG_CONFIG_HOME || join(home, '.config'), 'opencode', 'AGENTS.md'),
  pi: (home, env) => join(env.PI_CODING_AGENT_DIR || join(home, '.pi', 'agent'), 'AGENTS.md'),
  antigravity: (home) => join(home, '.gemini', 'AGENTS.md'),
};

export function gitRoot(cwd) {
  for (let dir = resolve(cwd); ; dir = dirname(dir)) {
    if (existsSync(join(dir, '.git'))) return dir;
    if (dir === dirname(dir)) return undefined;
  }
}

// The folder that holds the repository. Worktrees and submodules have a .git
// file, which leads back to the main checkout, bare repository, or superproject.
// The home folder and the filesystem root are never guessed.
export function defaultHomerepo(cwd, home = homedir()) {
  const root = gitRoot(cwd);
  if (!root) return undefined;
  let main = root;
  try {
    const link = readFileSync(join(root, '.git'), 'utf8')
      .match(/^gitdir:\s*(.+?)(?:[\\/]\.git|(?<=\.git))[\\/](?:worktrees|modules)[\\/]/);
    if (link) main = resolve(root, link[1]);
  } catch {
    // .git is a directory: a normal checkout.
  }
  const parent = dirname(main);
  return parent === dirname(parent) || parent === resolve(home) ? undefined : parent;
}

const claudeFiles = (dir) => [join(dir, 'CLAUDE.md'), join(dir, '.claude', 'CLAUDE.md')];
const realFile = (path) => (existsSync(path) ? realpathSync(path) : path);

function read(path) {
  if (!entryExists(path)) return '';
  if (!existsSync(path)) throw new Error(`broken symlink: ${path}`);
  if (!statSync(path).isFile()) throw new Error(`not a file: ${path}`);
  return readFileSync(path, 'utf8');
}

const markers = (tier) => [`<!-- agentic-tools:agents-md:${tier} start -->`, `<!-- agentic-tools:agents-md:${tier} end -->`];

function findBlock(text, tier, path) {
  const [start, end] = markers(tier);
  const from = text.indexOf(start);
  if (from === -1) return undefined;
  const to = text.indexOf(end, from);
  if (to === -1) throw new Error(`${path}: "${start}" has no end marker; repair the file and run again`);
  return { from, to: to + end.length, text: text.slice(from, to + end.length) };
}

// The lines of the installed block that start with `prefix`.
function installedLines(path, tier, prefix) {
  const block = findBlock(read(path), tier, path);
  return block ? block.text.split(/\r?\n/).filter((line) => line.startsWith(prefix)) : [];
}

// Creating AGENTS.md hides a CLAUDE.md that some agents fall back to, so point at
// it. Once installed, the block keeps the lines it has.
function alsoRead(path, tier, sources, label) {
  if (existsSync(path)) return installedLines(path, tier, ALSO_READ);
  return sources
    .filter((source) => read(source).replace(OWN_BLOCKS, '').trim())
    .map((source) => `${ALSO_READ}\`${label(source)}\`.`);
}

// Claude Code skips every AGENTS.md once a CLAUDE.md applies to the working
// directory. The user-global one does not count.
function claudeShadows(dir, userFile) {
  for (let current = dir; current !== dirname(current); current = dirname(current)) {
    const found = [...claudeFiles(current), join(current, 'CLAUDE.local.md')];
    if (found.some((file) => file !== userFile && existsSync(file))) return true;
  }
  return false;
}

function template(root, tier) {
  const file = join(root, AGENTS_MD_DIR, `${tier}.md`);
  const text = read(file).trim();
  if (!text) throw new Error(`missing or empty template: ${file}`);
  return text;
}

function resolveHomerepo(cwd, homerepo) {
  if (!homerepo) return undefined;
  const base = resolve(cwd, homerepo);
  if (base === dirname(base)) throw new Error('the homerepo cannot be the filesystem root');
  return base;
}

// Reads the disk but writes nothing; applyAgentsMd does the writing.
export function planAgentsMd({
  providers,
  tiers = TIERS,
  cwd = process.cwd(),
  home = homedir(),
  homerepo,
  env = process.env,
  root = PACKAGE_ROOT,
  installedOnly = false,
}) {
  const project = gitRoot(cwd) ?? resolve(cwd);
  const base = resolveHomerepo(cwd, homerepo);
  const userClaude = GLOBAL_FILES.claude(home, env);
  const tilde = (path) => (path === home || path.startsWith(home + sep) ? `~${path.slice(home.length)}` : path);
  const ops = new Map();
  const skipped = [];
  // Keyed by the real file, so a CLAUDE.md symlinked to AGENTS.md is written once.
  const add = (tier, path, parts) => {
    const key = realFile(path);
    if (!ops.has(key)) ops.set(key, { tier, path, body: parts.join('\n\n') });
  };

  if (tiers.includes('global')) {
    for (const id of providers) {
      if (!GLOBAL_FILES[id]) continue;
      const path = GLOBAL_FILES[id](home, env);
      if (installedOnly && !existsSync(dirname(path))) {
        skipped.push(`global layer for ${id}: ${tilde(dirname(path))} not found`);
        continue;
      }
      const pointer = base
        ? [`${POINTER}\`${tilde(base)}\`. When you work in a repository inside it, or in a worktree of one, and \`${tilde(join(base, 'AGENTS.md'))}\` is not in your context, read that file first.`]
        : installedLines(path, 'global', POINTER);
      const fallbacks = { opencode: [userClaude], pi: [join(dirname(path), 'CLAUDE.md')] };
      add('global', path, [template(root, 'global'), ...pointer, ...alsoRead(path, 'global', fallbacks[id] ?? [], tilde)]);
    }
  }

  for (const [tier, dir] of [['homerepo', base], ['project', project]]) {
    if (!tiers.includes(tier)) continue;
    if (!dir) {
      skipped.push('homerepo layer: pass --homerepo <path>');
      continue;
    }
    if (tier === 'project' && base && realFile(dir) === realFile(base)) {
      skipped.push('project layer: this folder is the homerepo');
      continue;
    }
    const agents = join(dir, 'AGENTS.md');
    const override = join(dir, 'AGENTS.override.md');
    const [main, nested] = claudeFiles(dir);
    const claude = [main, nested].filter((file) => file !== userClaude && existsSync(file));
    const sources = claude.filter((file) => realFile(file) !== realFile(agents));
    const targets = providers.includes('codex') && existsSync(override) ? [agents, override] : [agents];
    for (const path of targets) {
      add(tier, path, [template(root, tier), ...alsoRead(path, tier, sources, (file) => relative(dir, file))]);
    }
    if (!providers.includes('claude') || !claudeShadows(dir, userClaude)) continue;
    // Keep a personal setup personal instead of adding a tracked CLAUDE.md.
    const local = join(dir, 'CLAUDE.local.md');
    const imports = claude.length ? claude : [existsSync(local) ? local : main];
    for (const file of imports) add(tier, file, [file === nested ? '@../AGENTS.md' : '@AGENTS.md']);
  }
  return { ops: [...ops.values()], skipped };
}

function hasImport(text, line) {
  const prose = text.replace(/```[\s\S]*?```|`[^`\n]*`/g, '');
  const target = line === '@AGENTS.md' ? '(?:\\./)?AGENTS\\.md' : '\\.\\./AGENTS\\.md';
  return new RegExp(`(^|\\s)@${target}(?=$|[\\s.,;:)])`, 'm').test(prose);
}

// Adds a marked block and keeps the rest of the file. A file that already has
// the block is left alone unless force replaces it in place.
export function applyAgentsMd(ops, { force = false, dryRun = false } = {}) {
  // Every file is read and checked before the first write.
  const changes = ops.map(({ tier, path, body }) => {
    const old = read(path);
    const [start, end] = markers(tier);
    const block = `${start}\n${body}\n${end}`;
    const found = findBlock(old, tier, path);
    if (found) {
      const same = found.text.replace(/\r\n/g, '\n') === block;
      const action = same ? 'unchanged' : force ? 'update' : 'outdated';
      return { tier, path, action, text: old.slice(0, found.from) + block + old.slice(found.to) };
    }
    if (body.startsWith('@') && hasImport(old, body)) return { tier, path, action: 'unchanged' };
    const head = old.match(HEAD)[0];
    const rest = old.slice(head.length);
    const gap = head.endsWith('---') ? '\n' : '';
    const text = `${head}${gap}${block}\n${rest ? `\n${rest}` : ''}`;
    return { tier, path, action: existsSync(path) ? 'prepend' : 'create', text };
  });
  return changes.map(({ tier, path, action, text }) => {
    if (!dryRun && ['create', 'prepend', 'update'].includes(action)) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
    }
    return { tier, path, action };
  });
}

// Takes the marked blocks out again. A file with nothing else left is deleted.
export function removeAgentsMd({
  providers,
  tiers = TIERS,
  cwd = process.cwd(),
  home = homedir(),
  homerepo,
  env = process.env,
  dryRun = false,
}) {
  const project = gitRoot(cwd) ?? resolve(cwd);
  const base = resolveHomerepo(cwd, homerepo);
  const candidates = [];
  const skipped = [];
  if (tiers.includes('global')) {
    for (const id of providers) {
      if (!GLOBAL_FILES[id]) continue;
      const path = GLOBAL_FILES[id](home, env);
      candidates.push(['global', path]);
      if (id === 'codex') candidates.push(['global', join(dirname(path), 'AGENTS.md')]);
    }
  }
  for (const [tier, dir] of [['homerepo', base], ['project', project]]) {
    if (!tiers.includes(tier)) continue;
    if (!dir) {
      skipped.push('homerepo layer: pass --homerepo <path>');
      continue;
    }
    for (const name of ['AGENTS.md', 'AGENTS.override.md', 'CLAUDE.md', join('.claude', 'CLAUDE.md'), 'CLAUDE.local.md']) {
      candidates.push([tier, join(dir, name)]);
    }
  }

  const seen = new Set();
  const removed = [];
  for (const [tier, path] of candidates) {
    const key = `${tier}:${realFile(path)}`;
    if (!existsSync(path) || seen.has(key)) continue;
    seen.add(key);
    const old = read(path);
    const found = findBlock(old, tier, path);
    if (!found) continue;
    const text = old.slice(0, found.from) + old.slice(found.to).replace(/^(\r?\n){1,2}/, '');
    const action = text || lstatSync(path).isSymbolicLink() ? 'remove' : 'delete';
    removed.push({ tier, path, action });
    // Written at once: a file can hold two layers, and the next read needs this one.
    if (dryRun) continue;
    if (action === 'delete') rmSync(path);
    else writeFileSync(path, text);
  }
  return { removed, skipped };
}
