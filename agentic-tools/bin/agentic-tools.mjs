#!/usr/bin/env node
import { dirname, join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import {
  INSTALL_TARGETS,
  copySkillDir,
  entryExists,
  linkSkillDir,
  listSkillDirs,
  parseFrontmatter,
  targetDir,
  validateAll,
  validateSkill,
} from '../lib/skills.mjs';
import {
  COMMAND_TARGETS,
  commandDest,
  commandTargetDir,
  installCommand,
  listCommands,
  validateAllCommands,
  validateCommand,
} from '../lib/commands.mjs';
import { buildPlan, providerLabel, runInstallerTui } from '../lib/tui.mjs';
import { installPstack } from '../lib/pstack.mjs';
import {
  AGENTS_MD_DIR,
  GLOBAL_FILES,
  TIERS,
  applyAgentsMd,
  defaultHomerepo,
  planAgentsMd,
  removeAgentsMd,
} from '../lib/agents-md.mjs';
import { existsSync, readFileSync, statSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const packageRoot = resolve(here, '..');

class CliError extends Error {
  constructor(message, code = 2) {
    super(message);
    this.code = code;
  }
}

function usage() {
  console.log(`agentic-tools - reusable skills and commands for AI coding agents.

Usage:
  agentic-tools list [--commands] [options]        list the skills (or commands) in this package
  agentic-tools doctor [options]                   validate every SKILL.md and command, then exit
  agentic-tools install [options]                  interactive installer (terminal only, no names needed)
  agentic-tools install <name...> [options]        copy skills (or commands) into an agent directory
  agentic-tools install --all [options]            copy every skill (or command) in the pack
  agentic-tools install --agents-md [options]      add (or --remove) the layered AGENTS.md sections

Options:
  --root <path>        package root to inspect (default: this package)
  --commands           work with the commands pack instead of the skills pack
  --target <name>      install preset: skills: opencode (default), claude, agents, codex,
                       antigravity; commands: opencode (default), claude, pi, codex
  --global             install to the user-global directory instead of the project
  --dir <path>         explicit destination directory (overrides --target/--global)
  --all                select every skill or command in the pack
  --link               skills only: link to the canonical agents store instead of copying;
                       install the skill there first (--target agents) for the same scope
  --force              overwrite existing skills or commands
  --dry-run            report what would be installed without writing anything
  --json               print a machine-readable result object
  --help               show this help

AGENTS.md options (with --agents-md; --force, --dry-run, --json also apply):
  --tier <name>        global, homerepo, or project; repeatable (default: all)
  --global             same as --tier global
  --homerepo <path>    folder that holds your repositories; without it the
                       homerepo layer is skipped
  --target <name>      claude, codex, opencode, pi, antigravity, or agents (no
                       global file); repeatable. Default: the agents whose
                       config folder exists
  --remove             take the sections out again
  Existing files keep their content; the section is added once.

Skill targets (project / global):
  opencode     .opencode/skills        ~/.config/opencode/skills
  claude       .claude/skills          ~/.claude/skills
  agents       .agents/skills          ~/.agents/skills   (shared by Codex, OpenCode, Antigravity CLI)
  codex        .agents/skills          ~/.agents/skills   (alias for agents)
  antigravity  .agents/skills          ~/.gemini/config/skills

Command targets (project / global):
  opencode   .opencode/commands      ~/.config/opencode/commands
  claude     .claude/commands        ~/.claude/commands
  pi         .pi/prompts             ~/.pi/agent/prompts
  codex      .agents/skills          ~/.agents/skills

Skills live in <root>/skills/<name>/SKILL.md and are copied as whole directories
(or linked with --link; junctions on Windows).
Commands live in <root>/commands/<name>.md and are rendered per CLI: a single
markdown file for OpenCode, Claude Code, and Pi, a <name>/SKILL.md skill directory for Codex.
doctor checks skills for valid frontmatter (name, description), working relative
links, and in-page anchors, and commands for a description and a non-empty body;
exit code is 0 when everything is valid, 1 otherwise.`);
}

function parse(argv) {
  const o = { names: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if ((a === 'list' || a === 'doctor' || a === 'install') && o.command === undefined) {
      o.command = a;
      continue;
    }
    const val = () => {
      const v = argv[++i];
      if (v === undefined) throw new CliError(`Missing value for ${a}`);
      return v;
    };
    if (a === '--root') o.root = val();
    else if (a === '--target') {
      o.target = val();
      (o.targets ??= []).push(o.target);
    } else if (a === '--remove') o.remove = true;
    else if (a === '--dir') o.dir = val();
    else if (a === '--json') o.json = true;
    else if (a === '--global') o.global = true;
    else if (a === '--all') o.all = true;
    else if (a === '--force') o.force = true;
    else if (a === '--link') o.link = true;
    else if (a === '--dry-run') o.dryRun = true;
    else if (a === '--commands') o.commands = true;
    else if (a === '--agents-md') o.agentsMd = true;
    else if (a === '--homerepo') o.homerepo = val();
    else if (a === '--tier') (o.tiers ??= []).push(val());
    else if (a === '--help' || a === '-h') o.help = true;
    else if (a.startsWith('--')) throw new CliError(`Unknown option: ${a}`);
    else o.names.push(a);
  }
  return o;
}

function firstLine(text) {
  const line = String(text || '').trim().split(/\r?\n/)[0];
  return line.length > 100 ? `${line.slice(0, 97)}...` : line;
}

function frontmatterDescription(file) {
  try {
    return parseFrontmatter(readFileSync(file, 'utf8')).data.description || '';
  } catch {
    return '';
  }
}

function catalogItems(root) {
  return {
    skills: listSkillDirs(root).map((skill) => ({ name: skill.name, description: frontmatterDescription(skill.file) })),
    commands: listCommands(root).map((command) => ({ name: command.name, description: frontmatterDescription(command.file) })),
  };
}

function runList(opts, root) {
  const catalog = catalogItems(root);
  if (opts.commands) {
    const { commands } = catalog;
    if (opts.json) {
      console.log(JSON.stringify({ root, commands }, null, 2));
      return;
    }
    if (commands.length === 0) {
      console.log(`[agentic-tools] no commands found under ${root}`);
      return;
    }
    for (const command of commands) console.log(`${command.name}\t${firstLine(command.description)}`);
    return;
  }

  const { skills } = catalog;
  if (opts.json) {
    console.log(JSON.stringify({ root, skills }, null, 2));
    return;
  }
  if (skills.length === 0) {
    console.log(`[agentic-tools] no skills found under ${root}`);
    return;
  }
  for (const skill of skills) console.log(`${skill.name}\t${firstLine(skill.description)}`);
}

function runDoctor(opts, root) {
  const skills = validateAll(root).skills;
  const commands = validateAllCommands(root).commands;
  const agentsMd = existsSync(join(root, AGENTS_MD_DIR))
    ? TIERS.map((tier) => {
        const file = join(root, AGENTS_MD_DIR, `${tier}.md`);
        return { name: `agents-md/${tier}`, ok: existsSync(file) && readFileSync(file, 'utf8').trim() !== '' };
      })
    : [];
  // A partial root (skills only, commands only) is valid when what it has is
  // valid; a root with neither has nothing to validate.
  const ok = (skills.length > 0 || commands.length > 0)
    && skills.every((skill) => skill.ok)
    && commands.every((command) => command.ok)
    && agentsMd.every((template) => template.ok);

  if (opts.json) {
    console.log(JSON.stringify({ ok, root, skills, commands, agentsMd }, null, 2));
    process.exitCode = ok ? 0 : 1;
    return;
  }
  if (skills.length === 0 && commands.length === 0) {
    console.error(`[agentic-tools] no skills or commands found under ${root}`);
    process.exitCode = 1;
    return;
  }
  for (const skill of skills) {
    console.log(`${skill.ok ? '[ok]  ' : '[FAIL]'} ${skill.name}`);
    for (const error of skill.errors) console.log(`        error: ${error}`);
    for (const warning of skill.warnings) console.log(`        warn: ${warning}`);
  }
  for (const command of commands) {
    console.log(`${command.ok ? '[ok]  ' : '[FAIL]'} ${command.name}`);
    for (const error of command.errors) console.log(`        error: ${error}`);
  }
  for (const template of agentsMd) console.log(`${template.ok ? '[ok]  ' : '[FAIL]'} ${template.name}`);
  console.log(ok ? '[agentic-tools] all skills and commands valid' : '[agentic-tools] validation failed');
  process.exitCode = ok ? 0 : 1;
}

function selectNames(opts, available, noun) {
  let names = opts.names;
  if (opts.all) {
    if (names.length > 0) throw new CliError(`Cannot combine --all with ${noun} names`);
    names = available.map((entry) => entry.name);
  }
  if (names.length === 0) throw new CliError(`No ${noun}s selected; pass ${noun} names or --all`);
  return names;
}

function reportInstall(opts, root, kind, target, destBase, installed) {
  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          ok: true,
          root,
          kind,
          target,
          global: !!opts.global,
          dir: destBase,
          link: Boolean(opts.link),
          dryRun: !!opts.dryRun,
          installed,
        },
        null,
        2,
      ),
    );
    return;
  }
  for (const item of installed) {
    let verb;
    if (opts.dryRun) verb = opts.link ? 'would link' : 'would install';
    else if (item.action === 'overwrite') verb = 'updated';
    else verb = opts.link ? 'linked' : 'installed';
    console.log(`[agentic-tools] ${verb} ${item.name} -> ${item.path}`);
  }
  if (opts.dryRun) console.log('[agentic-tools] dry run: nothing written');
}

function runInstallSkills(opts, root) {
  const target = opts.target || 'opencode';
  if (!opts.dir && !INSTALL_TARGETS[target]) {
    throw new CliError(`Unknown target: ${target} (expected ${Object.keys(INSTALL_TARGETS).join(', ')})`);
  }

  const available = listSkillDirs(root);
  if (available.length === 0) throw new Error(`no skills found under ${root}`);

  const names = selectNames(opts, available, 'skill');
  const byName = new Map(available.map((skill) => [skill.name, skill]));
  const selected = [];
  for (const name of names) {
    const skill = byName.get(name);
    if (!skill) {
      const hint = listCommands(root).some((command) => command.name === name) ? '; did you mean --commands?' : '';
      throw new CliError(`Unknown skill: ${name}${hint} (available: ${available.map((s) => s.name).join(', ')})`);
    }
    selected.push(skill);
  }

  const destBase = opts.dir ? resolve(opts.dir) : targetDir(target, { global: opts.global });
  const canonicalBase = resolve(targetDir('agents', { global: !!opts.global }));
  if (opts.link && resolve(destBase) === canonicalBase) {
    throw new CliError(`--link: ${canonicalBase} is the canonical .agents/skills store; install without --link to populate it`);
  }

  const problems = [];
  for (const skill of selected) {
    const validation = validateSkill(skill);
    if (!validation.ok) problems.push(`${skill.name}: ${validation.errors.join('; ')}`);
    const source = join(canonicalBase, skill.name);
    const dest = join(destBase, skill.name);
    if (opts.link && !existsSync(join(source, 'SKILL.md'))) {
      problems.push(
        `${skill.name}: canonical skill missing at ${source}; install it first with --target agents${opts.global ? ' --global' : ''}`,
      );
    }
    if (entryExists(dest) && !opts.force) {
      problems.push(`${skill.name}: destination already exists (${dest}); use --force to overwrite`);
    }
  }
  if (problems.length > 0) throw new Error(`cannot install:\n  ${problems.join('\n  ')}`);

  const installed = selected.map((skill) => {
    const dest = join(destBase, skill.name);
    if (opts.dryRun) {
      return { name: skill.name, path: dest, action: entryExists(dest) ? 'overwrite' : 'create' };
    }
    return opts.link
      ? linkSkillDir(skill, destBase, { force: !!opts.force, sourceDir: join(canonicalBase, skill.name) })
      : copySkillDir(skill, destBase, { force: !!opts.force });
  });

  reportInstall(opts, root, 'skills', target, destBase, installed);
}

function runInstallCommands(opts, root) {
  if (opts.link) throw new CliError('--link applies to skills only; commands are rendered per CLI and copied');
  const target = opts.target || 'opencode';
  if (!opts.dir && !COMMAND_TARGETS[target]) {
    throw new CliError(`Unknown target: ${target} (expected ${Object.keys(COMMAND_TARGETS).join(', ')})`);
  }

  const available = listCommands(root);
  if (available.length === 0) throw new Error(`no commands found under ${root}`);

  const names = selectNames(opts, available, 'command');
  const byName = new Map(available.map((command) => [command.name, command]));
  const selected = [];
  for (const name of names) {
    const command = byName.get(name);
    if (!command) {
      const hint = listSkillDirs(root).some((skill) => skill.name === name) ? '; drop --commands to install it as a skill' : '';
      throw new CliError(`Unknown command: ${name}${hint} (available: ${available.map((c) => c.name).join(', ')})`);
    }
    selected.push(command);
  }

  const destBase = opts.dir ? resolve(opts.dir) : commandTargetDir(target, { global: opts.global });

  const problems = [];
  for (const command of selected) {
    const validation = validateCommand(command);
    if (!validation.ok) problems.push(`${command.name}: ${validation.errors.join('; ')}`);
    const dest = commandDest(command, destBase, target);
    if (entryExists(dest) && !opts.force) {
      problems.push(`${command.name}: destination already exists (${dest}); use --force to overwrite`);
    }
  }
  if (problems.length > 0) throw new Error(`cannot install:\n  ${problems.join('\n  ')}`);

  const installed = selected.map((command) =>
    installCommand(command, destBase, target, { force: !!opts.force, dryRun: !!opts.dryRun }),
  );

  reportInstall(opts, root, 'commands', target, destBase, installed);
}

function reportAgentsMd(results, { dryRun = false, skipped = [] } = {}) {
  const done = { create: 'created', prepend: 'prepended to', update: 'updated', remove: 'removed from', delete: 'deleted' };
  const planned = { create: 'would create', prepend: 'would prepend to', update: 'would update', remove: 'would remove from', delete: 'would delete' };
  const kept = { unchanged: 'unchanged', outdated: 'kept (differs; --force updates)' };
  for (const { tier, path, action } of results) {
    console.log(`[agentic-tools] ${kept[action] ?? (dryRun ? planned : done)[action]} ${tier} -> ${path}`);
  }
  for (const reason of skipped) console.log(`[agentic-tools] skipped ${reason}`);
  if (dryRun) console.log('[agentic-tools] dry run: nothing written');
}

function checkHomerepo(path) {
  if (path && !(existsSync(path) && statSync(path).isDirectory())) {
    throw new CliError(`--homerepo is not a directory: ${path}`);
  }
}

function runInstallAgentsMd(opts, root) {
  if (opts.names.length || opts.all || opts.commands || opts.dir || opts.link) {
    throw new CliError('--agents-md cannot be combined with names, --all, --commands, --dir, or --link');
  }
  if (opts.global && opts.tiers) throw new CliError('Use --global or --tier, not both');
  const tiers = opts.tiers ?? (opts.global ? ['global'] : TIERS);
  const unknownTier = tiers.find((tier) => !TIERS.includes(tier));
  if (unknownTier) throw new CliError(`Unknown tier: ${unknownTier} (expected ${TIERS.join(', ')})`);
  const known = [...Object.keys(GLOBAL_FILES), 'agents'];
  const unknown = opts.targets?.find((target) => !known.includes(target));
  if (unknown) throw new CliError(`Unknown target: ${unknown} (expected ${known.join(', ')})`);
  if (opts.tiers?.includes('homerepo') && !opts.homerepo) throw new CliError('--tier homerepo needs --homerepo <path>');
  checkHomerepo(opts.homerepo);

  const options = { providers: opts.targets ?? Object.keys(GLOBAL_FILES), tiers, homerepo: opts.homerepo };
  let results;
  let skipped;
  if (opts.remove) {
    ({ removed: results, skipped } = removeAgentsMd({ ...options, dryRun: opts.dryRun }));
  } else {
    const plan = planAgentsMd({ ...options, root, installedOnly: !opts.targets });
    results = applyAgentsMd(plan.ops, opts);
    skipped = plan.skipped;
  }
  if (opts.json) {
    const key = opts.remove ? 'removed' : 'installed';
    console.log(JSON.stringify({ ok: true, kind: 'agents-md', dryRun: !!opts.dryRun, [key]: results, skipped }, null, 2));
    return;
  }
  reportAgentsMd(results, { dryRun: opts.dryRun, skipped });
}

function shouldUseTui(opts) {
  return opts.command === 'install'
    && !opts.commands
    && !opts.all
    && opts.names.length === 0
    && !opts.dir
    && !opts.target
    && !opts.json
    && !opts.dryRun
    && Boolean(process.stdin.isTTY && process.stdout.isTTY);
}

async function runInteractiveInstall(opts, root) {
  const catalog = catalogItems(root);
  if (catalog.skills.length === 0 && catalog.commands.length === 0) {
    throw new Error(`no skills or commands found under ${root}`);
  }
  const cwd = process.cwd();
  const home = homedir();
  checkHomerepo(opts.homerepo);
  const homerepo = opts.homerepo ? resolve(opts.homerepo) : defaultHomerepo(cwd, home);
  const state = await runInstallerTui({
    catalog,
    cwd,
    home,
    initial: {
      scope: opts.global ? 'global' : 'project',
      method: opts.link ? 'link' : 'copy',
      overwrite: Boolean(opts.force),
      homerepo,
      root,
    },
  });
  if (!state) {
    console.log('[agentic-tools] cancelled');
    return;
  }
  const plan = buildPlan(state, { cwd, home });
  for (const entry of plan.skillTargets) {
    runInstallSkills({
      names: entry.names,
      target: entry.target,
      global: plan.global,
      link: entry.link,
      force: plan.overwrite,
    }, root);
  }
  for (const entry of plan.commandTargets) {
    runInstallCommands({
      names: entry.names,
      target: entry.target,
      global: plan.global,
      force: plan.overwrite,
    }, root);
  }
  if (plan.agentsMdSelected) {
    reportAgentsMd(applyAgentsMd(plan.agentsMd, { force: plan.overwrite }), { skipped: plan.agentsMdSkipped });
  }
  for (const skip of plan.skipped) {
    console.log(`[agentic-tools] skipped ${skip.name} command for ${skip.providers.map(providerLabel).join(', ')}: ${skip.reason}`);
  }
  for (const entry of plan.integrations) {
    console.log(`[agentic-tools] installing ${entry.name} -> ${providerLabel(entry.provider)} plugin ${entry.plugin} (${entry.scope} scope)`);
    const result = installPstack({ provider: entry.provider, scope: entry.scope, cwd });
    if (result.ok) {
      console.log(`[agentic-tools] installed ${entry.name} -> ${entry.plugin} (${result.scope} scope)`);
      console.log(`[agentic-tools] restart ${providerLabel(entry.provider)} to load pstack; see install/pstack.md for other agents`);
    } else {
      console.error(`[agentic-tools] failed to install ${entry.name}: ${result.message}`);
      if (result.step) console.error(`[agentic-tools] run manually: ${result.step}`);
      process.exitCode = 1;
    }
  }
  for (const skip of plan.skippedIntegrations) {
    console.log(`[agentic-tools] skipped ${skip.name}: ${skip.reason}`);
  }
}

async function runInstall(opts, root) {
  if (!opts.agentsMd && (opts.remove || opts.tiers)) throw new CliError('--remove and --tier need --agents-md');
  if (opts.agentsMd) runInstallAgentsMd(opts, root);
  else if (opts.commands) runInstallCommands(opts, root);
  else if (shouldUseTui(opts)) await runInteractiveInstall(opts, root);
  else runInstallSkills(opts, root);
}

async function main(opts) {
  const root = resolve(opts.root || packageRoot);
  if (opts.command === 'list') runList(opts, root);
  else if (opts.command === 'doctor') runDoctor(opts, root);
  else if (opts.command === 'install') await runInstall(opts, root);
  else usage();
}

let opts;
try {
  opts = parse(process.argv.slice(2));
  if (opts.help) usage();
  else await main(opts);
} catch (e) {
  const code = e instanceof CliError ? e.code : 1;
  const json = opts?.json ?? process.argv.includes('--json');
  if (json) {
    process.stdout.write(JSON.stringify({ ok: false, error: e.message }, null, 2) + '\n');
  } else {
    process.stderr.write(`[agentic-tools] ${e.message}\n`);
  }
  process.exitCode = code;
}
