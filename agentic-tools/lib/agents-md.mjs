import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const AGENTS_MD = { name: 'agents.md', description: 'Layered AGENTS.md: global, homerepo, project; shared NOTES.md memory' };
export const TIERS = ['global', 'homerepo', 'project'];

const TEMPLATE_DIR = fileURLToPath(new URL('../agents-md/', import.meta.url));

// Only these agents document a user-global instruction file.
export const GLOBAL_FILES = {
  claude: (home, env) => join(env.CLAUDE_CONFIG_DIR || join(home, '.claude'), 'CLAUDE.md'),
  codex: (home, env) => {
    const dir = env.CODEX_HOME || join(home, '.codex');
    // Codex ignores AGENTS.md when an override file sits next to it.
    const override = join(dir, 'AGENTS.override.md');
    return existsSync(override) ? override : join(dir, 'AGENTS.md');
  },
  opencode: (home) => join(home, '.config', 'opencode', 'AGENTS.md'),
  pi: (home) => join(home, '.pi', 'agent', 'AGENTS.md'),
  antigravity: (home) => join(home, '.gemini', 'AGENTS.md'),
};

export function gitRoot(cwd) {
  for (let dir = resolve(cwd); ; dir = dirname(dir)) {
    if (existsSync(join(dir, '.git'))) return dir;
    if (dir === dirname(dir)) return undefined;
  }
}

// The folder that holds the repository. A linked worktree lives elsewhere, so
// follow its .git file back to the main checkout.
export function defaultHomerepo(cwd) {
  const root = gitRoot(cwd);
  if (!root) return undefined;
  let main = root;
  try {
    const link = readFileSync(join(root, '.git'), 'utf8').match(/^gitdir:\s*(.+?)[\\/]\.git[\\/]worktrees[\\/]/);
    if (link) main = resolve(root, link[1]);
  } catch {
    // .git is a directory: a normal checkout.
  }
  return dirname(main);
}

const claudeFiles = (dir) => [join(dir, 'CLAUDE.md'), join(dir, '.claude', 'CLAUDE.md')];

// Claude Code skips every AGENTS.md once a CLAUDE.md applies to the working
// directory. The user-global one does not count.
function claudeShadows(dir, userFile) {
  for (let current = dir; current !== dirname(current); current = dirname(current)) {
    const found = [...claudeFiles(current), join(current, 'CLAUDE.local.md')];
    if (found.some((file) => file !== userFile && existsSync(file))) return true;
  }
  return false;
}

const template = (tier) => readFileSync(join(TEMPLATE_DIR, `${tier}.md`), 'utf8').trim();

// Reads the disk but writes nothing; applyAgentsMd does the writing.
export function planAgentsMd({ providers, tiers = TIERS, cwd = process.cwd(), home = homedir(), homerepo, env = process.env }) {
  const root = gitRoot(cwd) ?? resolve(cwd);
  const base = homerepo ? resolve(cwd, homerepo) : undefined;
  if (base && base === dirname(base)) throw new Error('the homerepo cannot be the filesystem root');
  const userClaude = GLOBAL_FILES.claude(home, env);
  const ops = new Map();
  const add = (tier, path, body) => ops.has(path) || ops.set(path, { tier, path, body });

  if (tiers.includes('global')) {
    const pointer = base && tiers.includes('homerepo')
      ? `\n\nThe homerepo is \`${base}\`. When you work inside it and \`${join(base, 'AGENTS.md')}\` is not in your context, read that file first.`
      : '';
    for (const id of providers) {
      if (!GLOBAL_FILES[id]) continue;
      const path = GLOBAL_FILES[id](home, env);
      // A new OpenCode AGENTS.md would hide the CLAUDE.md it falls back to.
      const fallback = id === 'opencode' && !existsSync(path) && existsSync(userClaude)
        ? `\n\nAlso read \`${userClaude}\`.`
        : '';
      add('global', path, `${template('global')}${pointer}${fallback}`);
    }
  }

  for (const [tier, dir] of [['homerepo', base], ['project', root]]) {
    if (!dir || !tiers.includes(tier) || (tier === 'project' && dir === base)) continue;
    const agents = join(dir, 'AGENTS.md');
    const claude = claudeFiles(dir).filter((file) => file !== userClaude && existsSync(file));
    // Same fallback problem for a folder that only had a CLAUDE.md.
    const keep = !existsSync(agents) && claude.length ? '\n\nAlso read the `CLAUDE.md` of this folder.' : '';
    add(tier, agents, `${template(tier)}${keep}`);
    if (!providers.includes('claude') || !claudeShadows(dir, userClaude)) continue;
    for (const file of claude.length ? claude : [join(dir, 'CLAUDE.md')]) {
      add(tier, file, file === join(dir, 'CLAUDE.md') ? '@AGENTS.md' : '@../AGENTS.md');
    }
  }
  return [...ops.values()];
}

// Prepends a marked block and keeps the rest of the file. A file that already
// has the block is left alone unless force replaces it in place.
export function applyAgentsMd(ops, { force = false, dryRun = false } = {}) {
  for (const { path } of ops) {
    if (existsSync(path) && !statSync(path).isFile()) throw new Error(`not a file: ${path}`);
  }
  return ops.map(({ tier, path, body }) => {
    const exists = existsSync(path);
    const old = exists ? readFileSync(path, 'utf8') : '';
    const start = `<!-- agentic-tools:agents-md:${tier} start -->`;
    const end = `<!-- agentic-tools:agents-md:${tier} end -->`;
    const block = `${start}\n${body}\n${end}`;
    const from = old.indexOf(start);
    const to = old.indexOf(end, from);
    let action = exists ? 'prepend' : 'create';
    let text = old ? `${block}\n\n${old}` : `${block}\n`;
    if (from !== -1 && to !== -1) {
      const current = old.slice(from, to + end.length);
      action = current === block ? 'unchanged' : force ? 'update' : 'outdated';
      text = old.slice(0, from) + block + old.slice(to + end.length);
    } else if (body.startsWith('@') && /@(\.{1,2}\/)?AGENTS\.md\b/.test(old)) {
      action = 'unchanged';
    }
    if (!dryRun && (action === 'create' || action === 'prepend' || action === 'update')) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
    }
    return { tier, path, action };
  });
}
