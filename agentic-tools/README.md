# agentic-tools

Reusable prompts, skills, slash commands (and hooks) for AI coding agents I use daily.

The pack is language-agnostic: its prompts, skills, and commands are text the agent reads, not programs that run in your project.

- Prompt templates are standalone text for reuse or adaptation
- Skill is a `SKILL.md` with YAML frontmatter and instructions an agent loads when a task matches
- Command is a Markdown prompt installed as a slash command in OpenCode, Claude Code, Pi, or Codex CLI.
- Installer guides are separate upstream setup instructions, not installable agent skills.

## Requirements

- **Node 20+** — only to run the `agentic-tools` validator.
- An agent that can load skills or commands (e.g. Claude Code, Codex CLI, OpenCode, Pi, Antigravity).
  See [Use a skill](#use-a-skill) and [Use a command](#use-a-command).

## Install

Install the pack itself. This only puts it on disk — it does **not** add any
skill to your agent; choose skills in [Use a skill](#use-a-skill).

- Install the released tarball (no npm registry account needed):

  ```bash
  npm i -D https://github.com/faetschi-bot/faetschi-bot-utils/releases/download/agentic-tools-latest/agentic-tools.tgz
  ```

- Or vendor it from the
[`faetschi-bot-utils`](https://github.com/faetschi-bot/faetschi-bot-utils)
monorepo (`agentic-tools/`):

  ```bash
  # Vendored copy
  cp -r agentic-tools /path/to/project/tools/agentic-tools
  node tools/agentic-tools/bin/agentic-tools.mjs doctor
  
  # Git submodule (share one copy across projects)
  git submodule add https://github.com/faetschi-bot/faetschi-bot-utils tools/faetschi-bot-utils
  node tools/faetschi-bot-utils/agentic-tools/bin/agentic-tools.mjs doctor
  ```

## Tools/Skills/Commands

| Type | Tool/skill | Use it when |
|------|------------|-------------|
| Prompt collection | [`prompts/`](./prompts) | Browsing standalone prompt templates to reuse directly or adapt into commands. |
| Skill | [`critical-advisor`](./skills/critical-advisor/SKILL.md) | The user asks for an independent, critical-thinking advisor to challenge assumptions and highlight blind spots. |
| Skill | [`karpathy-guidelines`](./skills/karpathy-guidelines/SKILL.md) | Applying guidelines for simple, surgical code changes with explicit assumptions and verifiable goals. |
| Skill | [`agent-friendly-code`](./skills/agent-friendly-code/SKILL.md) | Writing or changing code, auditing a codebase for agent-hostile structure, or setting up a project's agent instruction file. Applies the read-time cost bar. |
| Skill | [`test-audit`](./skills/test-audit/SKILL.md) | Writing, changing, reviewing, or sweeping tests. Gates new tests at authoring time and audits existing tests for low-value, implementation-coupled, or duplicative coverage. |
| Skill | [`state-audit`](./skills/state-audit/SKILL.md) | Finding implicit state machines and bugs, then assessing each flow for user, developer, and agent experience (UX/DX/AX) while preserving behavior. |
| Skill | [`analyze-architecture`](./skills/analyze-architecture/SKILL.md) | Analyzing or improving architecture: maps the past week's repeat patches, finds a shared structural cause, and proposes before/after SVG diagrams to choose from. |
| Skill | [`visual-recap`](./skills/visual-recap/SKILL.md) | Turning a PR, branch, commit, or diff into a visual recap. Pairs with `visual-shot recap` — the skill authors `recap.json`, the CLI renders it. |
| Skill | [`pr-artifacts`](./skills/pr-artifacts/SKILL.md) | Opening or updating any pull request, or setting up a project's artifact gate. Requires before/after evidence in every PR — backend, UI, docs — and ships the checker plus CI gate. |
| Skill | [`simple-english`](./skills/simple-english/SKILL.md) | Writing, rewriting, reviewing, or checking technical documentation in ASD-STE100 Simplified Technical English. |
| Skill | [`remotion`](./skills/remotion/SKILL.md) | Installing Remotion or building, previewing, rendering, and verifying code-rendered videos: product demos, launch and marketing videos, programmatic motion graphics. |
| Skill | [`show-me`](./skills/show-me/SKILL.md) | Explaining the current topic visually: pseudocode, call or component trees, file trees, Mermaid, diffs, or one focused HTML artifact. Vendored from `humanlayer/skills`. |
| Skill | [`deepen-simplify`](./skills/deepen-simplify/SKILL.md) | Deepening modules and simplifying interfaces in existing code. Behavior-preserving: ranked complexity audit, then one surgical change. |
| Skill | [`prune-tests`](./skills/prune-tests/SKILL.md) | Pruning tests that guard no behavior. Vendored from `caldoai/skills`. |
| Skill | [`prune-comments`](./skills/prune-comments/SKILL.md) | Deleting or sweeping comments, lowering a comment baseline, or continuing a comment ban. Sorts every comment into tautology, stale, excuse, or decision record. |
| Skill | [`dataviz`](./skills/dataviz/SKILL.md) | Creating charts, plots, dashboards, or other data visualizations with accessible colors, marks, and interactions. Bundled with Claude Code. |
| Skill collection | [Matt Pocock skills](./install/matt-pocock-skills.md) | The complete vendored engineering, productivity, in-progress, and miscellaneous collection from `mattpocock/skills`; all are included by `install --all`. |
| Command | [`catch-up`](./commands/catch-up.md) | Returning to a project and needing the branch state, in-progress work, and next step. |
| Command | [`clean-codebase-loop`](./commands/clean-codebase-loop.md) | Running an autonomous whole-codebase simplification loop that ends in a PR or set of PRs. |
| Command | [`correct`](./commands/correct.md) | Turning repeated repo mistakes into architecture, types, lints, tests, and formal models, each proven against a real past bug. |
| Command | [`craft-goal`](./commands/craft-goal.md) | Turning an idea or task into a clear, verifiable Goal through a guided dialogue. |
| Command | [`debug`](./commands/debug.md) | Investigating an issue to root cause before any fix is proposed. |
| Command | [`explore`](./commands/explore.md) | Getting a high-level orientation tour of an unfamiliar codebase. |
| Command | [`finish`](./commands/finish.md) | Asking a separate agent to review completed work for remaining bugs and improvements. |
| Command | [`handoff-review`](./commands/handoff-review.md) | Producing a review handoff for another agent to review the work. |
| Command | [`plan-feature`](./commands/plan-feature.md) | Turning a feature idea into a concrete implementation plan through a guided dialogue. |
| Command | [`product-audit`](./commands/product-audit.md) | Independently auditing a product and codebase, comparing it with a greenfield design, and producing a prioritized roadmap. |
| Command | [`prune-instructions`](./commands/prune-instructions.md) | Auditing agent-facing docs and skills, replacing enforceable prose with code, lints, and tests, and proving by ablation which text still earns its context. |
| Command | [`reduce-entropy`](./commands/reduce-entropy.md) | Running an incremental architecture-governance loop that removes duplication and coupling, enforces constraints in CI, and delivers reviewable branches. |
| Command | [`schedule-task`](./commands/schedule-task.md) | Defining a scheduled task (self-contained prompt, schedule, model) through a guided dialogue. |
| Command | [`summary`](./commands/summary.md) | Summarizing the current session, optionally focused on a topic. |
| Command | [`ui-smells`](./commands/ui-smells.md) | Auditing a UI for LLM slop — fake telemetry, leaked internals, purple auroras, card inception, emoji, and marketing copy — then fixing each at its root. |
| Command | [`weigh`](./commands/weigh.md) | Comparing distinct approaches with trade-offs and a recommendation. |
| Command | [`workspace-review`](./commands/workspace-review.md) | Reviewing workspace changes for correctness, adequacy, and security. |
| Command | [`prune-comments`](./commands/prune-comments.md) | Running one focused tranche of the comment sweep: deleting what the code shows, recording excuses as issues, keeping decision records. |
| Install guide (not a skill) | [`Remotion`](./install/remotion.md) | Installing Remotion, its upstream agent skills, and proving a render on Claude Code, Codex, OpenCode, or Pi. |
| Install guide (not a skill) | [Matt Pocock skills](./install/matt-pocock-skills.md) | Installing all bundled skills from a fresh checkout and updating the vendored upstream collection. |
| Install guide (not a skill) | [pstack](./install/pstack.md) | Installing pstack in Cursor, Claude Code, Codex, OpenCode, or Antigravity, a skill pack for rigorous engineering workflows such as `/poteto-mode`. The TUI offers it as an optional Claude Code or Codex plugin install. |

## Prompt templates

The [`prompts/`](./prompts) directory contains portable, standalone prompt
templates. They are included in the release package for browsing and copying,
but are not installed or validated by the CLI. When a template should become an
invokable slash command, adapt it into `commands/` and follow the
[command authoring guide](#adding-a-command-maintainers).

## Interactive installer

Run `npx agentic-tools install` in a terminal with no names or flags to open a
three-step picker. Everything starts selected, so pressing Enter three times
installs every skill and command to every provider.

![Interactive installer, step 1: providers](./docs/tui-providers.png)

1. **Providers.** Toggle Claude Code, Codex CLI, OpenCode, Pi, Antigravity, and
   General (`.agents`). The hint on each row shows whether it takes skills,
   commands, or both.
2. **Skills & commands.**
   - The list scrolls through the full catalog: `↑`/`↓`
   move one row, PageUp/PageDown move a page, Home/End jump to the ends, and
   the step header shows the visible range.
   - The name column widens to fit the longest skill or command name. Toggle
   individual items with space, or a whole group: `s` toggles all skills, `c`
   toggles all commands, `a` toggles everything, including the optional
   `agents.md` and `pstack` entries at the end.
   - `pstack` starts unselected. Selecting it with Claude Code or Codex CLI
   as a provider runs that agent's plugin CLI
   (`claude plugin marketplace add cursor/plugins`, then
   `claude plugin install pstack@cursor-plugins`, or the `codex plugin`
   equivalents). Claude Code honors Project/Global scope; Codex installs at
   user scope. Other providers skip it; Cursor, OpenCode, and Antigravity users
   follow [install/pstack.md](./install/pstack.md).
4. **Review.** `s` switches Project/Global scope, `m` switches skills between
   Copy and Link (links point into the shared `.agents/skills` store and install
   its canonical copy automatically), and `f` toggles overwriting existing
   destinations. The Optional section shows the pstack plugin targets, or the
   skipped hint when neither Claude Code nor Codex CLI is selected. `↑`/`↓`
   scroll when the list is longer than the terminal. Enter
   installs.

![Interactive installer, step 2: skills](./docs/tui-items.png)

![Interactive installer, step 2: commands and optional pstack](./docs/tui-commands.png)

If a command and a skill share a name and a provider would write both to the
same directory (Codex and General `.agents` both write command skills to
`.agents/skills`), the command is skipped and the review screen and install
output say so. The other providers still receive it.

![Interactive installer, step 3: review with pstack selected](./docs/tui-review.png)

`npx agentic-tools install --global`, `--link`, and `--force` pre-seed the
corresponding review options. Esc steps back, `q` or Ctrl+C cancels. Without a
TTY (CI, pipes, `--json`) a bare `install` keeps the scripting error and the
flag-based commands above stay unchanged.


## CLI

```
agentic-tools list [--commands] [options]        list the skills (or commands) in this package
agentic-tools doctor [options]                   validate every SKILL.md and command, then exit
agentic-tools install [options]                  interactive installer (terminal only, no names needed)
agentic-tools install <name...> [options]        copy skills (or commands) into an agent directory
agentic-tools install --all [options]            copy every skill (or command) in the pack
```

| Flag | Meaning |
|------|---------|
| `--root <path>` | package root to inspect (default: this package) |
| `--commands` | work with the commands pack instead of the skills pack |
| `--target <name>` | install preset: skills — `opencode` (default), `claude`, `agents`, `codex`, `antigravity`; commands — `opencode` (default), `claude`, `pi`, `codex` |
| `--global` | install to the user-global dir instead of the project |
| `--dir <path>` | explicit destination dir (overrides `--target`/`--global`) |
| `--all` | select every skill or command in the pack |
| `--link` | skills only: symlink to the canonical `agents` store instead of copying (see [One shared copy across CLIs](#one-shared-copy-across-clis)) |
| `--force` | overwrite existing skills or commands |
| `--dry-run` | report what would be installed without writing anything |
| `--json` | print a machine-readable result object |

`doctor` validates every `skills/*/SKILL.md`: frontmatter has a `name` that
matches the directory plus a non-empty `description`, and all relative links and
in-page anchors resolve. It validates every `commands/*.md`: a non-empty
`description` and a non-empty body with no unresolved `{{` template variables.
It exits non-zero on any problem, so CI and agents can verify the pack before
trusting it.

```bash
$ npx agentic-tools doctor --json
{
  "ok": true,
  "root": "/path/to/agentic-tools",
  "skills": [
    { "name": "agent-friendly-code", "ok": true, "errors": [], "warnings": [] },
    { "name": "test-audit", "ok": true, "errors": [], "warnings": [] }
  ],
  "commands": [
    { "name": "catch-up", "ok": true, "errors": [] }
  ]
}
```

## Layered AGENTS.md

Claude Code and Codex each keep private memory, so switching agents loses the
context. These sections move the memory into the repository (`NOTES.md`).

| Layer | File | Section |
|-------|------|---------|
| Global | `~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`, `~/.config/opencode/AGENTS.md`, `~/.pi/agent/AGENTS.md`, `~/.gemini/AGENTS.md` | [precedence and memory rule](./agents-md/global.md) |
| Homerepo | `<homerepo>/AGENTS.md` | [rules across repositories](./agents-md/homerepo.md) |
| Project | `<git root>/AGENTS.md` | [the `NOTES.md` protocol](./agents-md/project.md) |

```bash
npx agentic-tools install --agents-md --homerepo ~/repos --dry-run   # preview
npx agentic-tools install --agents-md --homerepo ~/repos             # all three
npx agentic-tools install --agents-md --tier project                 # one layer
npx agentic-tools install --agents-md --homerepo ~/repos --remove    # take it out
```

In the interactive installer, select `agents.md` under Optional. It writes all
three layers for the selected providers whatever the Project/Global scope, and
the review screen lists each file first. The homerepo defaults to the folder that
holds the current repository, unless that is your home folder or `/`; set it with
`--homerepo <path>`.

- Only agents whose config folder exists get a global file. `--target <name>`
  (repeatable) picks them yourself.
- Existing content stays. The section is added once inside HTML comment markers,
  after any frontmatter; `--force` replaces only that marked section.
- `--remove` strips the sections and deletes a file that has nothing else left.
- Codex and Antigravity do not load files above a git root, so the global section
  points them to the homerepo file.
- Claude Code ignores `AGENTS.md` when a `CLAUDE.md` applies. In that case the
  installer adds an `@AGENTS.md` import to that layer. Claude Code older than
  2.1.277 does not read `AGENTS.md` at all.
- `NOTES.md` is committed, so parallel branches can conflict on it. Resolve the
  conflict by keeping what is still true.

## Use a skill

`install <name...>` copies only the named skills; `install --all` copies every
skill in the pack. List what is available with `npx agentic-tools list`. Each
selected directory — the `SKILL.md` plus any supporting files — is validated
first and copied into the agent's skills directory, where it is discovered
automatically:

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

It refuses to overwrite an existing skill directory unless you pass `--force`.
Because the whole selection is checked before anything is copied, a single
existing destination without `--force` refuses the entire batch. `install` also
supports `--dry-run` to preview and `--json` for scripting.

### One shared copy across CLIs

Codex CLI, OpenCode, and Antigravity CLI read the shared `.agents/skills` store
directly, so `agents` (and its alias `codex`) is the canonical target. Claude
Code and the Antigravity IDE read their own directories; `--link` installs each
skill there as a symlink to the canonical copy (a junction on Windows, so no
admin rights are needed):

```bash
# Canonical copy for Codex CLI, OpenCode, and Antigravity CLI
npx agentic-tools install --all --target agents --global

# Link Claude Code and the Antigravity IDE to those canonical copies
npx agentic-tools install --all --target claude --global --link
npx agentic-tools install --all --target antigravity --global --link
```

`--link` requires the skill to exist in the canonical `agents` store for the
same scope (`.agents/skills` in the project, `~/.agents/skills` with
`--global`). It is refused for `agents`/`codex` itself and for any destination
that resolves to that store, and for commands, which are rendered per CLI and
copied. `--force` replaces an existing copy with a link. After updating the
pack, refresh the canonical copies with
`install --all --target agents --global --force`; every link points at them, so
the other agents see the update immediately.

Skills installed outside this pack (Claude Code plugins, other installers) are
not listed by `install`. Keep them in the same canonical store: put them in
`.agents/skills`, where Codex CLI, OpenCode, and Antigravity CLI read them, and
link or copy them into `~/.claude/skills` and `~/.gemini/config/skills` if
Claude Code or the Antigravity IDE should see them too.

To copy by hand instead, OpenCode reads `.opencode/skills/`, and also auto-loads
`.claude/skills/` and `.agents/skills/` in the project plus their
`~/.<agent>/skills` global forms; you can also register this pack's `skills/`
directory directly via `skills.paths` in `opencode.json`. Alternatively point the
agent at the file for a single task: "follow
`node_modules/agentic-tools/skills/test-audit/SKILL.md`".

## Use a command

`install --commands <name...>` installs slash-command prompts, rendered into
each CLI's own command format; `install --all --commands` installs every
command in the pack. See [`commands/README.md`](./commands/README.md) for the
full list, the OpenChamber provenance, and the per-CLI mapping.

```bash
# OpenCode project commands: <project>/.opencode/commands/<name>.md -> /catch-up
npx agentic-tools install catch-up --commands

# Claude Code user commands: ~/.claude/commands/<name>.md -> /catch-up
npx agentic-tools install catch-up --commands --target claude --global

# Pi user prompts: ~/.pi/agent/prompts/<name>.md -> /catch-up
npx agentic-tools install catch-up --commands --target pi --global

# Codex CLI user skills: ~/.agents/skills/<name>/SKILL.md -> $catch-up
npx agentic-tools install clean-codebase-loop --commands --target codex --global
```

Command targets (project / global):

| Target | Project | Global | Written as |
|--------|---------|--------|------------|
| `opencode` (default) | `.opencode/commands` | `~/.config/opencode/commands` | `<name>.md` |
| `claude` | `.claude/commands` | `~/.claude/commands` | `<name>.md` |
| `pi` | `.pi/prompts` | `~/.pi/agent/prompts` | `<name>.md` |
| `codex` | `.agents/skills` | `~/.agents/skills` | `<name>/SKILL.md` |

Commands carry the same guarantees as skills: the selection is validated before
anything is written, existing destinations are refused without `--force`, and
`--dry-run` and `--json` behave the same. Run `/reload` in Pi after installing
so the new prompt templates register.

## Adding a command

1. Create `commands/<name>.md` (lowercase kebab-case) with a `description`
   (plus an optional `argument-hint` for Pi) and a non-empty prompt body.
2. Resolve every template variable; `doctor` rejects a body containing `{{`.
3. Run `npx agentic-tools doctor` and require `ok`.

## Adding a skill

1. Create `skills/<name>/SKILL.md` with frontmatter:

   ```markdown
   ---
   name: <name>
   description: "One or two sentences saying when to invoke this skill."
   ---
   ```

2. Keep `name` lowercase kebab-case and equal to the directory name.
3. Keep relative links inside the skill directory so they resolve after copy.
4. Run `npx agentic-tools doctor` and require `ok`.

## Agents and CI

- [`AGENTS.md`](./AGENTS.md) is the canonical recipe for AI agents: bootstrap,
  `doctor --json` verification, how to attach a skill, and how to add one.

## Releasing

Releases are GitHub Release tarballs — no npm registry account or 2FA involved.
**Releases are automatic on merge:** bump `"version"` in
`agentic-tools/package.json`, commit, and merge to `main`. The
`Release agentic-tools` workflow creates the `agentic-tools-v<version>` tag and
GitHub Release. If the version was already released, the workflow is a no-op. You
do not push tags by hand.
