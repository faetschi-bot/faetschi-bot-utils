import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';

export const SKILLS_DIR = 'skills';
export const MAX_DESCRIPTION = 1024;
// Advisory budgets: descriptions are listed in every session, and the skill
// body is loaded on every matching task. Warnings (not errors) so existing
// skills keep passing while regrowth is visible.
export const WARN_DESCRIPTION = 400;
export const WARN_SKILL_LINES = 250;
const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// Model-invoked skills are selected by their description, so it must lead with
// when to use them, not what they contain.
const TRIGGER_RE = /^(use (this skill )?(when|whenever|before)|invoke when|trigger (this )?if)\b/i;

export const INSTALL_TARGETS = {
  opencode: { project: ['.opencode', 'skills'], global: ['.config', 'opencode', 'skills'] },
  claude: { project: ['.claude', 'skills'], global: ['.claude', 'skills'] },
  agents: { project: ['.agents', 'skills'], global: ['.agents', 'skills'] },
  codex: { project: ['.agents', 'skills'], global: ['.agents', 'skills'] },
  antigravity: { project: ['.agents', 'skills'], global: ['.gemini', 'config', 'skills'] },
};

export function targetDir(target, { global = false, cwd = process.cwd(), home = homedir() } = {}) {
  const spec = INSTALL_TARGETS[target];
  if (!spec) return undefined;
  return join(global ? home : cwd, ...(global ? spec.global : spec.project));
}

// lstat-based so a dangling symlink still counts as an existing destination.
export function entryExists(path) {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
}

export function copySkillDir(skill, destBase, { force = false } = {}) {
  const base = resolve(destBase);
  const dest = join(base, skill.name);
  const existed = entryExists(dest);
  if (existed && !force) {
    throw new Error(`destination already exists: ${dest} (use --force to overwrite)`);
  }
  if (existed) rmSync(dest, { recursive: true, force: true });
  mkdirSync(base, { recursive: true });
  cpSync(skill.dir, dest, { recursive: true });
  return { name: skill.name, path: dest, action: existed ? 'overwrite' : 'create' };
}

// Links one skill directory to a canonical installed copy instead of copying
// it. Junctions on Windows need no elevation; POSIX gets a normal dir symlink.
export function linkSkillDir(skill, destBase, { force = false, sourceDir } = {}) {
  const base = resolve(destBase);
  const dest = join(base, skill.name);
  const target = resolve(sourceDir ?? skill.dir);
  if (!existsSync(join(target, 'SKILL.md'))) {
    throw new Error(`link source is missing SKILL.md: ${target}`);
  }
  const existed = entryExists(dest);
  if (existed && !force) {
    throw new Error(`destination already exists: ${dest} (use --force to overwrite)`);
  }
  if (existed) rmSync(dest, { recursive: true, force: true });
  mkdirSync(base, { recursive: true });
  symlinkSync(target, dest, process.platform === 'win32' ? 'junction' : 'dir');
  return { name: skill.name, path: dest, action: existed ? 'overwrite' : 'create' };
}

export function listSkillDirs(root) {
  const dir = join(root, SKILLS_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => ({
      name: entry.name,
      dir: join(dir, entry.name),
      file: join(dir, entry.name, 'SKILL.md'),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function parseFrontmatter(text) {
  const errors = [];
  const data = {};
  if (!text.startsWith('---')) {
    errors.push('missing YAML frontmatter (file must start with ---)');
    return { data, body: text, errors };
  }
  const end = text.indexOf('\n---', 3);
  if (end === -1) {
    errors.push('unterminated frontmatter (no closing ---)');
    return { data, body: '', errors };
  }
  const lines = text.slice(3, end).split('\n');
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].trim().match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    // Folded (`>`) and literal (`|`) blocks continue on indented lines.
    const block = value.match(/^([>|])[-+]?$/);
    if (block) {
      const parts = [];
      for (i++; i < lines.length && /^\s+\S/.test(lines[i]); i++) parts.push(lines[i].trim());
      i--;
      value = parts.join(block[1] === '|' ? '\n' : ' ');
    } else if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    data[match[1]] = value;
  }
  return { data, body: text.slice(end + 4), errors };
}

export function relativeLinks(text) {
  const links = [];
  const re = /\[[^\]]*\]\(([^)]+)\)/g;
  let match;
  while ((match = re.exec(text)) !== null) {
    const href = match[1].trim();
    if (!href || href.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(href)) continue;
    links.push(href);
  }
  return links;
}

export function anchorLinks(text) {
  const links = [];
  const re = /\[[^\]]*\]\((#[^)\s]+)\)/g;
  let match;
  while ((match = re.exec(text)) !== null) links.push(match[1].slice(1));
  return links;
}

export function slugify(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function headingAnchors(text) {
  const body = text.startsWith('---') ? text.slice(text.indexOf('\n---', 3) + 4) : text;
  const counts = new Map();
  for (const line of body.split('\n')) {
    const match = line.match(/^#{1,6}\s+(.*\S)\s*$/);
    if (!match) continue;
    const slug = slugify(match[1]);
    if (slug) counts.set(slug, (counts.get(slug) ?? 0) + 1);
  }
  const anchors = new Set();
  for (const [slug, count] of counts) {
    anchors.add(slug);
    for (let i = 1; i < count; i++) anchors.add(`${slug}-${i}`);
  }
  return anchors;
}

export function validateSkill(skill) {
  const errors = [];
  const warnings = [];
  if (!existsSync(skill.file)) {
    return { name: skill.name, ok: false, errors: ['missing SKILL.md'], warnings };
  }
  const text = readFileSync(skill.file, 'utf8');
  const parsed = parseFrontmatter(text);
  errors.push(...parsed.errors);

  if (!parsed.data.name) errors.push('frontmatter: missing "name"');
  else if (parsed.data.name !== skill.name) {
    errors.push(`frontmatter name "${parsed.data.name}" does not match directory "${skill.name}"`);
  } else if (!NAME_RE.test(parsed.data.name)) {
    errors.push(`name "${parsed.data.name}" must be lowercase kebab-case`);
  }

  if (!parsed.data.description) errors.push('frontmatter: missing "description"');
  else if (parsed.data.description.length > MAX_DESCRIPTION) {
    errors.push(`description is ${parsed.data.description.length} chars (max ${MAX_DESCRIPTION})`);
  } else if (parsed.data.description.length > WARN_DESCRIPTION) {
    warnings.push(
      `description is ${parsed.data.description.length} chars (warn at ${WARN_DESCRIPTION}); shorten it`,
    );
  }

  const modelInvoked = parsed.data['disable-model-invocation'] !== 'true';
  if (modelInvoked && parsed.data.description && !TRIGGER_RE.test(parsed.data.description)) {
    warnings.push('description should lead with a trigger ("Use when ...") so the agent knows when to invoke it');
  }

  const lineCount = text.split('\n').length;
  if (lineCount > WARN_SKILL_LINES) {
    warnings.push(`SKILL.md is ${lineCount} lines (warn at ${WARN_SKILL_LINES}); move detail to references/`);
  }

  const skillDir = resolve(skill.dir);
  for (const href of relativeLinks(text)) {
    const target = href.split('#')[0];
    if (!target) continue;
    const abs = resolve(dirname(skill.file), target);
    if (abs !== skillDir && !abs.startsWith(skillDir + sep)) {
      warnings.push(`link escapes the skill directory: ${href}`);
      continue;
    }
    if (!existsSync(abs)) errors.push(`broken relative link: ${href}`);
  }

  const anchors = headingAnchors(text);
  for (const anchor of anchorLinks(text)) {
    if (!anchors.has(anchor)) errors.push(`broken anchor: #${anchor}`);
  }

  return { name: skill.name, ok: errors.length === 0, errors, warnings };
}

export function validateAll(root) {
  const skills = listSkillDirs(root).map(validateSkill);
  return { ok: skills.length > 0 && skills.every((skill) => skill.ok), skills };
}
