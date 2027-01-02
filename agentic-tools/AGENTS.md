# agentic-tools — agent guide

A small, language-agnostic pack of prompts, skills, and slash commands for AI
coding agents. Each skill is a `SKILL.md` with YAML frontmatter
(`name`, `description`) and a body of instructions; each command is a
`commands/<name>.md` prompt installed as a CLI slash command. Standalone prompt
templates live in `prompts/` and are not installed by the CLI. This file is the
canonical recipe; prefer it and `agentic-tools --help` over reading the source.

## What an agent needs

| Capability | Why |
|------------|-----|
| Read access to this repo (or the release tarball) | To install the pack and read the skills and prompts. |
| Write access to the **target** project | To copy a skill into the agent's skills directory. |
| Node 20+ | To run the `agentic-tools` validator. |

Nothing else, and nothing runs in the target project: a skill is text the agent
reads, not a program.

## Bootstrap (pick one)

```bash
# A. Release tarball (recommended)
npm i -D https://github.com/faetschi-bot/faetschi-bot-utils/releases/download/agentic-tools-latest/agentic-tools.tgz

# B. Vendored copy
cp -r agentic-tools /path/to/project/tools/agentic-tools

# C. Git submodule (one copy shared across projects)
git submodule add https://github.com/faetschi-bot/faetschi-bot-utils tools/faetschi-bot-utils
```

## Install every skill from a checkout

When asked to install all skills from a fresh clone of this repository, run the
bundled installer from the monorepo root. The pack includes the vendored
Matt Pocock skills, so this installs them with the rest of the collection:

```bash
node agentic-tools/bin/agentic-tools.mjs install --all --root agentic-tools --target agents --global
```

This installs to `~/.agents/skills`, which Codex and other agents that support
the Agent Skills directory convention can discover. For a project-local install
or another agent target, use the `install` options below. See
[`install/matt-pocock-skills.md`](./install/matt-pocock-skills.md) for the
vendoring and upstream update details.

## Verify before reporting success

Always run the machine-readable check and require `"ok": true`:

```bash
npx agentic-tools doctor --json
```

It validates every `skills/*/SKILL.md`: frontmatter has a `name` that matches the
directory plus a non-empty `description`, and all relative links and in-page
anchors resolve. It validates every `commands/*.md`: a non-empty `description`
and a non-empty body with no unresolved `{{` template variables. It exits
non-zero on any problem.

## Use a skill

In an interactive terminal a bare `npx agentic-tools install` opens the
three-step TUI (providers, skills and commands, review; skills and commands
start selected, and the optional `pstack` entry at the end starts unselected).
Selecting `pstack` with Claude Code or Codex CLI chosen as a provider runs that
agent's plugin CLI to install `pstack@cursor-plugins`; other providers skip it
and point at `install/pstack.md`. It is for people at a keyboard: agents and
scripts must pass names or `--all`, because without a TTY the bare command
keeps exiting with the usage error. `--global`, `--link`, and `--force` pre-seed the review options. The
skills/commands step scales to the full catalog: PageUp/PageDown, Home, and End
navigate it, the step header shows the visible item range, and the name column
widens for long names. A command whose name collides with a selected skill in
the same `.agents/skills` directory (Codex and General `.agents`) is skipped and
reported.

The flag-based path is `install`. Name the skills you want, or pass `--all`; each
selected directory (the `SKILL.md` plus any supporting files) is copied into the
agent's skills directory:

```bash
# OpenCode project skills: <project>/.opencode/skills/<name>/
npx agentic-tools install test-audit

# Every skill, into the user-global OpenCode dir (~/.config/opencode/skills/)
npx agentic-tools install --all --global

# Other presets, or an explicit destination directory
npx agentic-tools install test-audit --target claude
npx agentic-tools install test-audit --target agents --global
npx agentic-tools install test-audit --target antigravity --global
npx agentic-tools install --all --dir ./tools/skills
```

Targets (project / global):

| Target | Project | Global |
|--------|---------|--------|
| `opencode` (default) | `.opencode/skills` | `~/.config/opencode/skills` |
| `claude` | `.claude/skills` | `~/.claude/skills` |
| `agents` | `.agents/skills` | `~/.agents/skills` |
| `codex` | `.agents/skills` | `~/.agents/skills` |
| `antigravity` | `.agents/skills` | `~/.gemini/config/skills` |

`install` validates the selection and checks every destination before copying
anything, then copies each skill to `<dir>/<name>`. It refuses to overwrite an
existing skill directory unless you pass `--force`; if any selected destination
exists, the whole selection is refused and nothing is copied. It also supports
`--dry-run` and `--json`.

One shared copy across CLIs: Codex CLI, OpenCode, and Antigravity CLI read
`.agents/skills` directly, so `agents` (or its alias `codex`) is the canonical
store. Claude Code and the Antigravity IDE read their own directories. Add
`--link` to install a skill there as a symlink (a junction on Windows) to the
canonical copy instead of copying it:

```bash
npx agentic-tools install --all --target agents --global
npx agentic-tools install --all --target claude --global --link
npx agentic-tools install --all --target antigravity --global --link
```

`--link` requires the skill in the canonical `agents` store for the same scope,
is refused for `agents`/`codex` or any destination resolving to that store, and
applies to skills only; commands are rendered per CLI and copied. `--force`
replaces an existing copy with a link. Refresh canonical copies with
`install --all --target agents --global --force` after updating the pack; the
links follow them. Skills installed outside this pack are not listed by
`install`; keep them in `.agents/skills` as well and link or copy them into the
Claude and Antigravity dirs if those agents need them.

Alternatives when you do not want to install:

1. **Copy by hand** into the agent's skills directory:

   ```bash
   mkdir -p .opencode/skills
   cp -r node_modules/agentic-tools/skills/test-audit .opencode/skills/
   ```

   OpenCode also auto-loads `.claude/skills/` and `.agents/skills/` in the
   project and their `~/.<agent>/skills` global forms, and you can register this
   pack's `skills/` directory directly via `skills.paths` in `opencode.json`.

2. **Point the agent at the file** when you invoke it, e.g. "follow
   `node_modules/agentic-tools/skills/test-audit/SKILL.md`". Use this when you
   want the skill for one task and not for the whole project.

List what is available with:

```bash
npx agentic-tools list            # skills
npx agentic-tools list --commands # commands
```

## Install the layered AGENTS.md

Run `npx agentic-tools install --agents-md --homerepo <path> --dry-run`, show the
user the file list, then run it without `--dry-run`. Ask for the homerepo path if
you do not know it. `--tier global|homerepo|project` installs one layer, and `--remove`
takes the sections out. Existing content is kept. Details:
[README](./README.md#layered-agentsmd).

## Use a command

`install --commands <name...>` installs slash-command prompts; `--all` installs
every command in the pack. Each command is rendered for the target CLI's own
format:

```bash
# OpenCode project commands: <project>/.opencode/commands/<name>.md -> /catch-up
npx agentic-tools install catch-up --commands

# Claude Code user commands: ~/.claude/commands/<name>.md -> /catch-up
npx agentic-tools install catch-up --commands --target claude --global

# Pi user prompts: ~/.pi/agent/prompts/<name>.md -> /catch-up
npx agentic-tools install catch-up --commands --target pi --global

# Codex CLI user skills: ~/.agents/skills/<name>/SKILL.md -> $catch-up
npx agentic-tools install catch-up --commands --target codex --global
```

Command targets (project / global):

| Target | Project | Global | Written as |
|--------|---------|--------|------------|
| `opencode` (default) | `.opencode/commands` | `~/.config/opencode/commands` | `<name>.md` |
| `claude` | `.claude/commands` | `~/.claude/commands` | `<name>.md` |
| `pi` | `.pi/prompts` | `~/.pi/agent/prompts` | `<name>.md` |
| `codex` | `.agents/skills` | `~/.agents/skills` | `<name>/SKILL.md` |

The same guarantees as skills apply: the selection is validated before anything
is written, existing destinations are refused without `--force`, and
`--dry-run` and `--json` behave the same. See
[`commands/README.md`](./commands/README.md) for what each command is and how
the OpenChamber port maps onto each CLI.

## Skills

| Skill | Use it when |
|-------|-------------|
| [`critical-advisor`](./skills/critical-advisor/SKILL.md) | The user asks for an independent, critical-thinking advisor to challenge assumptions and highlight blind spots. |
| [`agent-friendly-code`](./skills/agent-friendly-code/SKILL.md) | Writing or changing code, auditing a codebase for agent-hostile structure, or setting up a project's agent instruction file. Applies the read-time cost bar. |
| [`test-audit`](./skills/test-audit/SKILL.md) | Writing, changing, reviewing, or sweeping tests. Gates new tests and audits low-value, implementation-coupled, or duplicative coverage. |
| [`state-audit`](./skills/state-audit/SKILL.md) | Finding implicit state machines and bugs, then assessing each flow for user, developer, and agent experience (UX/DX/AX) while preserving behavior. |
| [`analyze-architecture`](./skills/analyze-architecture/SKILL.md) | Analyzing or improving architecture: maps the past week's repeat patches, finds a shared structural cause, and proposes before/after SVG diagrams to choose from. |
| [`visual-recap`](./skills/visual-recap/SKILL.md) | Turning a large, multi-file, UI/schema/API/architecture change into a visual recap. Authors the `recap.json` that `visual-shot recap` renders. |
| [`pr-artifacts`](./skills/pr-artifacts/SKILL.md) | Opening or updating any PR, or setting up a project's PR artifact contract. Requires before/after evidence in every PR and ships the checker plus CI gate. |
| [`simple-english`](./skills/simple-english/SKILL.md) | Writing, rewriting, reviewing, or checking technical documentation in ASD-STE100 Simplified Technical English. |
| [`remotion`](./skills/remotion/SKILL.md) | Installing Remotion or building, previewing, rendering, and verifying code-rendered videos. Defers authoring rules to the upstream `remotion-best-practices` skill. |
| [`show-me`](./skills/show-me/SKILL.md) | Understanding the current topic visually: pseudocode, call trees, component trees, shallow file trees, Mermaid, diffs, or one focused HTML artifact. Vendored from `humanlayer/skills`. |
| [`deepen-simplify`](./skills/deepen-simplify/SKILL.md) | Deepening modules and simplifying interfaces in existing code. Behavior-preserving: ranked complexity audit, then one surgical change. |
| [`prune-tests`](./skills/prune-tests/SKILL.md) | Pruning tests that guard no behavior. Vendored from `caldoai/skills`. |
| [`prune-comments`](./skills/prune-comments/SKILL.md) | Deleting or sweeping comments, lowering a comment baseline, or continuing a comment ban. Sorts every comment into tautology, stale, excuse, or decision record; tranche-based, never grep-only. |
| [`dataviz`](./skills/dataviz/SKILL.md) | Creating charts, plots, dashboards, or other data visualizations with accessible colors, marks, and interactions. Bundled with Claude Code. |
| Matt Pocock skills | Engineering, productivity, in-progress, and miscellaneous skills vendored from [`mattpocock/skills`](https://github.com/mattpocock/skills); see [`install/matt-pocock-skills.md`](./install/matt-pocock-skills.md) for the complete list and update instructions. |

## Commands

| Command | Use it when |
|---------|-------------|
| [`catch-up`](./commands/catch-up.md) | Returning to a project and needing the branch state, in-progress work, and next step. |
| [`clean-codebase-loop`](./commands/clean-codebase-loop.md) | Running an autonomous whole-codebase simplification loop that ends in a PR or set of PRs. |
| [`correct`](./commands/correct.md) | Turning repeated repo mistakes into architecture, types, lints, tests, and formal models, each proven against a real past bug. |
| [`craft-goal`](./commands/craft-goal.md) | Turning an idea or task into a clear, verifiable Goal through a guided dialogue. |
| [`debug`](./commands/debug.md) | Investigating an issue to root cause before any fix is proposed. |
| [`explore`](./commands/explore.md) | Getting a high-level orientation tour of an unfamiliar codebase. |
| [`handoff-review`](./commands/handoff-review.md) | Producing a review handoff for another agent to review the work. |
| [`plan-feature`](./commands/plan-feature.md) | Turning a feature idea into a concrete implementation plan through a guided dialogue. |
| [`prune-instructions`](./commands/prune-instructions.md) | Auditing agent-facing docs and skills, replacing enforceable prose with code, lints, and tests, and proving by ablation which text still earns its context. |
| [`reduce-entropy`](./commands/reduce-entropy.md) | Running an incremental architecture-governance loop that removes duplication and coupling, enforces constraints in CI, and delivers reviewable branches. |
| [`schedule-task`](./commands/schedule-task.md) | Defining a scheduled task (self-contained prompt, schedule, model) through a guided dialogue. |
| [`summary`](./commands/summary.md) | Summarizing the current session, optionally focused on a topic. |
| [`ui-smells`](./commands/ui-smells.md) | Auditing a UI for LLM slop — fake telemetry, leaked internals, purple auroras, card inception, emoji, and marketing copy — then fixing each at its root. |
| [`weigh`](./commands/weigh.md) | Comparing distinct approaches with trade-offs and a recommendation. |
| [`workspace-review`](./commands/workspace-review.md) | Reviewing workspace changes for correctness, adequacy, and security. |
| [`prune-comments`](./commands/prune-comments.md) | Running one focused tranche of the comment sweep: deleting what the code shows, recording excuses as issues, keeping decision records. |
| [`product-audit`](./commands/product-audit.md) | Independently auditing a product and codebase, comparing it with a greenfield design, and producing a prioritized roadmap. |

## Installer guides

| Guide | Use it when |
|-------|-------------|
| [`install/remotion.md`](./install/remotion.md) | The user wants to install Remotion, install its upstream agent skills, or prove a render. This is a setup guide, not an agent skill; the `remotion` skill wraps it. |
| [`install/matt-pocock-skills.md`](./install/matt-pocock-skills.md) | Installing all bundled skills from a fresh checkout, including the vendored Matt Pocock collection, or updating that vendored collection. |
| [`install/pstack.md`](./install/pstack.md) | The user wants to install pstack in Cursor, Claude Code, Codex, OpenCode, or Antigravity and run `/setup-pstack` and `/poteto-mode`, including the TUI's optional Claude Code or Codex plugin install. This is a setup guide, not an agent skill. |

## Vendored skills

A skill can be copied from upstream instead of written here. Keep the source
files verbatim, ship its `LICENSE`/`NOTICE.md` inside the skill directory so the
attribution travels with `install`, and point at the upstream repo in the
provenance note here. `simple-english` is vendored from
[0xpili/simplified-technical-english](https://github.com/0xpili/simplified-technical-english),
`show-me` from [humanlayer/skills](https://github.com/humanlayer/skills), and
`prune-tests` verbatim from
[caldoai/skills](https://github.com/caldoai/skills/tree/main/skills/prune-tests).
`dataviz` is copied verbatim from the Claude Code bundled skill archive supplied
by the maintainer; the archive did not include a license or notice. Its
`NOTICE.md` records that provenance.
The 39 skills from `mattpocock/skills` are vendored at the commit recorded in
each skill's `NOTICE.md`; the upstream MIT license is included with every skill.
See [`install/matt-pocock-skills.md`](./install/matt-pocock-skills.md) for the
included skill groups and update process. Vendored bodies stay verbatim, but
their `description` frontmatter is rewritten locally to lead with a trigger;
re-apply that rewrite after copying upstream updates.

## Adding a skill (maintainers)

1. Create `skills/<name>/SKILL.md` with frontmatter:

   ```markdown
   ---
   name: <name>
   description: >-
     Use when the user says "<trigger>", or asks to <task>.
   ---
   ```

   The description is the agent's trigger, not a summary of the skill: lead
   with `Use when ...` (or `Use before ...`, `Invoke when ...`, `Trigger this
   if ...`) and name the user's words. Leave the how-to for the body. This is
   the [tstack](https://github.com/t3dotgg/tstack) convention. Skills with
   `disable-model-invocation: true` are user-invoked and may describe
   themselves instead.
2. The `name` must be lowercase kebab-case and equal the directory name.
3. Keep relative links inside the skill directory so they resolve after copy.
4. Keep the pack cheap: target a description of 240 characters or less and a
   `SKILL.md` of about 100 lines; move detail into `references/`. `doctor` warns
   above 400 characters or 250 lines, and when a model-invoked description does
   not lead with a trigger.
5. Run `npx agentic-tools doctor` and require `ok`.

## Adding a command (maintainers)

1. Create `commands/<name>.md` (lowercase kebab-case) with frontmatter:

   ```markdown
   ---
   description: "One or two sentences saying when to invoke this command."
   argument-hint: "[topic]"   # optional; Pi shows it in command completion
   ---
   ```

2. Write the prompt body. Put the user-visible prompt first, then any
   instructions, and resolve every template variable — `doctor` rejects a body
   containing `{{`.
3. Run `npx agentic-tools doctor` and require `ok`, then `npm test`.

## Releasing (maintainers)

Do not tag by hand. Bump `version` in `agentic-tools/package.json`, merge to
`main`; the release workflow detects the new version and publishes the tarball.
