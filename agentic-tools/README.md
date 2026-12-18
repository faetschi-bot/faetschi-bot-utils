# agentic-tools

Reusable prompts, skills, and slash commands (and, later, hooks) for AI coding
agents. Prompt templates are standalone text for reuse or adaptation; each
skill is a `SKILL.md` with YAML frontmatter and instructions an agent loads when
a task matches; each command is a Markdown prompt installed as a slash command
in OpenCode, Pi, or Codex CLI. Installer guides are separate upstream setup
instructions, not installable agent skills. The pack is language-agnostic: its
prompts, skills, and commands are text the agent reads, not programs that run
in your project.

## Tools/Skills/Commands

| Type | Tool/skill | Use it when |
|------|------------|-------------|
| Prompt collection | [`prompts/`](./prompts) | Browsing standalone prompt templates to reuse directly or adapt into commands. |
| Skill | [`karpathy-guidelines`](./skills/karpathy-guidelines/SKILL.md) | Applying guidelines for simple, surgical code changes with explicit assumptions and verifiable goals. |
| Skill | [`agent-friendly-code`](./skills/agent-friendly-code/SKILL.md) | Writing or changing code, auditing a codebase for agent-hostile structure, or setting up a project's agent instruction file. Applies the read-time cost bar. |
| Skill | [`test-audit`](./skills/test-audit/SKILL.md) | Writing, changing, reviewing, or sweeping tests. Gates new tests at authoring time and audits existing tests for low-value, implementation-coupled, or duplicative coverage. |
| Skill | [`state-audit`](./skills/state-audit/SKILL.md) | Finding implicit state machines and bugs, then assessing each flow for user, developer, and agent experience (UX/DX/AX) while preserving behavior. |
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
| Command | [`craft-goal`](./commands/craft-goal.md) | Turning an idea or task into a clear, verifiable Goal through a guided dialogue. |
| Command | [`debug`](./commands/debug.md) | Investigating an issue to root cause before any fix is proposed. |
| Command | [`explore`](./commands/explore.md) | Getting a high-level orientation tour of an unfamiliar codebase. |
| Command | [`finish`](./commands/finish.md) | Asking a separate agent to review completed work for remaining bugs and improvements. |
| Command | [`handoff-review`](./commands/handoff-review.md) | Producing a review handoff for another agent to review the work. |
| Command | [`plan-feature`](./commands/plan-feature.md) | Turning a feature idea into a concrete implementation plan through a guided dialogue. |
| Command | [`product-audit`](./commands/product-audit.md) | Independently auditing a product and codebase, comparing it with a greenfield design, and producing a prioritized roadmap. |
| Command | [`prune-instructions`](./commands/prune-instructions.md) | Auditing agent-facing docs and skills, replacing enforceable prose with code, lints, and tests, and proving by ablation which text still earns its context. |
| Command | [`schedule-task`](./commands/schedule-task.md) | Defining a scheduled task (self-contained prompt, schedule, model) through a guided dialogue. |
| Command | [`summary`](./commands/summary.md) | Summarizing the current session, optionally focused on a topic. |
| Command | [`weigh`](./commands/weigh.md) | Comparing distinct approaches with trade-offs and a recommendation. |
| Command | [`workspace-review`](./commands/workspace-review.md) | Reviewing workspace changes for correctness, adequacy, and security. |
| Command | [`prune-comments`](./commands/prune-comments.md) | Running one focused tranche of the comment sweep: deleting what the code shows, recording excuses as issues, keeping decision records. |
| Install guide (not a skill) | [`Remotion`](./install/remotion.md) | Installing Remotion, its upstream agent skills, and proving a render on Claude Code, Codex, OpenCode, or Pi. |
| Install guide (not a skill) | [Matt Pocock skills](./install/matt-pocock-skills.md) | Installing all bundled skills from a fresh checkout and updating the vendored upstream collection. |

## Prompt templates

The [`prompts/`](./prompts) directory contains portable, standalone prompt
templates. They are included in the release package for browsing and copying,
but are not installed or validated by the CLI. When a template should become an
invokable slash command, adapt it into `commands/` and follow the
[command authoring guide](#adding-a-command-maintainers).

## Requirements

- **Node 20+** — only to run the `agentic-tools` validator.
- An agent that can load skills or commands (e.g. OpenCode, Pi, Codex CLI).
  See [Use a skill](#use-a-skill) and [Use a command](#use-a-command).

## Install

Install the pack itself. This only puts it on disk — it does **not** add any
skill to your agent; choose skills in [Use a skill](#use-a-skill).

Install the released tarball (no npm registry account needed):

```bash
npm i -D https://github.com/faetschi-bot/faetschi-bot-utils/releases/download/agentic-tools-latest/agentic-tools.tgz
npx agentic-tools doctor
```

Or vendor it from the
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

## CLI

```
agentic-tools list [--commands] [options]        list the skills (or commands) in this package
agentic-tools doctor [options]                   validate every SKILL.md and command, then exit
agentic-tools install <name...> [options]        copy skills (or commands) into an agent directory
agentic-tools install --all [options]            copy every skill (or command) in the pack
```

| Flag | Meaning |
|------|---------|
| `--root <path>` | package root to inspect (default: this package) |
| `--commands` | work with the commands pack instead of the skills pack |
| `--target <name>` | install preset: skills — `opencode` (default), `claude`, `agents`; commands — `opencode` (default), `pi`, `codex` |
| `--global` | install to the user-global dir instead of the project |
| `--dir <path>` | explicit destination dir (overrides `--target`/`--global`) |
| `--all` | select every skill or command in the pack |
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

### agent-friendly-code

Three modes, one cost model: the next reader is an agent, so reads truncate,
attention degrades with context, and grep is the navigation API.

- **Authoring** applies the bar to the agent's own edits: small searchable
  units, grep-unique names, provenance comments, explicit types, flat control
  flow, contextual errors, headless tests, injectable dependencies.
- **Audit** sweeps an existing codebase read-only, ranks findings by navigation
  cost, records [candidate evidence](./skills/agent-friendly-code/SKILL.md#audit),
  and lands one coherent behavior-preserving batch at a time.
- **Conventions** encodes the project-specific choices in `AGENTS.md` (or the
  equivalent) from a template, without duplicating the skill.

The skill is deliberately project-agnostic: the test command, formatter, and
framework conventions come from the target project's `AGENTS.md` and CI config.

### test-audit

Two modes, one value bar:

- **Authoring** gates every new or changed test at write time with four
  questions: what contract it protects, what regression makes it fail, why
  existing coverage misses that failure, and whether it needs a test-only
  production seam.
- **Audit** sweeps existing tests for assertion-free probes, self-comparisons,
  copied fixtures, exact source greps, duplicated contracts, mocks that
  implement the asserted behavior, and similar [junk
  patterns](./skills/test-audit/SKILL.md#junk-patterns).

The skill is deliberately project-agnostic: it defines the value bar, while the
concrete test command, formatter, and review gate come from the target project's
`AGENTS.md` and CI config.

### state-audit

Find the states a feature moves through, then the bugs where it moves wrong.

- **Find** status enums, flag combinations, pending requests, jobs, queues,
  uploads, sync, auth, and records written to two places; map each machine's
  states, events, guards, and owner.
- **Prove** only the bugs a real user or service can trigger, with the sequence,
  `file:line` evidence, and a `reproduced` / `traced in code` / `unproven` mark.
- **Explain later** from the saved `.state-audit/<scope>.md` report, re-checking
  the current branch before recommending a fix.

Read-only by default: it reports the smallest fix but changes no code unless
asked.

### visual-recap

Turns a change that already exists into a reviewable visual artifact — a
self-contained HTML report (optionally a PNG) with a file map, annotated diffs,
diagrams, schema/API summaries, and real before/after screenshots.

- The skill is the **authoring** half: read the diff, decide what matters, and
  write a strict, versioned `recap.json` (file map, `diff`, `data-model`,
  `api-endpoint`, `callout`, `image-pair`, `mermaid`, `tabs`, and more).
- Rendering is the **`visual-shot` CLI's** `recap` command, which validates every
  block and bakes Mermaid SVG + syntax highlighting into an offline HTML file:

  ```bash
  npx visual-shot recap --from recap.json --out tmp/images/PRs/recap.html --png --json
  ```

- Pair it with real UI captures for the strongest review: `visual-shot --url …`
  before and after, referenced from an `image-pair` block.

The split is deliberate: the agent supplies judgment (what changed and why), and
a deterministic renderer supplies the artifact, so a recap can be reproduced and
diffed like any other file.

### pr-artifacts

Makes evidence the definition of done for every pull request, not only UI
changes. The skill defines the contract, captures a real before -> after from
the base commit, and maps each change type — backend, API, schema, perf, infra,
refactor, docs — to a headline artifact rendered by `visual-shot` or plain
Markdown.

- The **contract**: a non-empty `## Artifact` section in every PR, showing the
  delta, reproducible, with the baseline captured before the change.
- **Enforcement ships with it**: a copy-paste `AGENTS.md` block, a PR template,
  a CI workflow, and `scripts/check-pr-artifact.mjs` — a zero-dependency checker
  that both CI and the agent run before review.
- The artifact is **not always visual**: a failing->passing terminal capture, a
  before/after payload, a schema diff, or a benchmark table satisfy it; a GIF is
  only better when motion is the point.

### simple-english

Vendored verbatim from
[0xpili/simplified-technical-english](https://github.com/0xpili/simplified-technical-english)
(renamed to `simple-english` for a shorter install name; MIT, and the ASD-STE100
word list stays ASD property — see the skill's `NOTICE.md`). It makes the agent
write and rewrite technical documentation in ASD-STE100 Simplified Technical
English: the verb, sentence, word, and safety rules, an 869-word approved list,
substitutions, before/after examples, and an optional `scripts/ste_check.py`
checker. Because the whole skill directory is copied, `install simple-english`
brings its references, examples, and script along; it is text plus one optional
Python 3 checker.

### show-me

Vendored verbatim from
[humanlayer/skills](https://github.com/humanlayer/skills) (MIT, plugin `show-me`
1.0.1 — see the skill's `NOTICE.md` and `LICENSE`). It turns an explanation into
the smallest visual that makes the point: pseudocode for logic, a call tree for
control flow, a component tree for UI, a shallow file tree for layout, Mermaid
for interaction and data flow, a `diff` when only the delta matters, and one
focused HTML diagram or slide deck when Mermaid is not enough.

The skill is prose only — no references, scripts, or dependencies — and it tells
the agent to put each visual next to the sentence it supports instead of
replacing the answer with a wall of diagrams. Upstream sets
`disable-model-invocation: true`, so on harnesses that honor it (Claude Code)
the skill is invoked explicitly rather than auto-selected; other harnesses
ignore the key and load it on the description like any other skill.

### deepen-simplify

Deepens modules and simplifies interfaces without changing behavior.

- **Audit first**: find one rule implemented twice, wrappers that only forward,
  and callers that must know internal state or call order; rank the top 3 by
  complexity removed, tie-broken by smallest diff.
- **Land only #1**: delete more than you add, add no dependencies, keep the
  public API, and stop if the change spreads past ~5 files.
- **Proof**: each candidate names the test that shows behavior is unchanged;
  untested code gets a characterization test first or stays alone.

### prune-tests

Vendored verbatim from
[caldoai/skills](https://github.com/caldoai/skills/tree/main/skills/prune-tests)
(MIT; see the skill's `LICENSE`). It removes tests that do not guard intended
behavior: tests of removed code, platform behavior, mocked units, type-system
guarantees, and implementation details. It also directs the agent to remove
production code that existed only for the deleted tests.

### dataviz

Copied verbatim from the Claude Code bundled skill archive supplied by the
maintainer. It includes chart-selection and accessibility guidance, seven
reference files, and JavaScript and Python palette validators. The supplied
archive did not include a license or notice; see the skill's `NOTICE.md`.

### prune-comments

Deletes comments the code already shows and keeps the ones it cannot. Every
candidate is sorted into four categories — tautology (delete), stale (delete
the dead clause), excuse (file an issue first, then delete), decision record
(keep in place, or move cross-cutting ones to the project's decision-record
home). The sweep is tranche-based, hunts with every line-comment prefix the
project's languages use, never deletes on a grep match alone, and never
touches pragmas, tool directives, license headers, or generated and vendored
paths. It runs the project's comment baseline gate when one exists and never
lets the baseline grow. Derived from the `delete-comment` sweep in the
`faetschi/trust-boundary` repository, generalized so the tracker, the
decision-record home, the languages, and the baseline gate all come from the
target project instead of being hard-coded.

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
npx agentic-tools install --all --dir ./tools/skills
```

Targets (project / global):

| Target | Project | Global |
|--------|---------|--------|
| `opencode` (default) | `.opencode/skills` | `~/.config/opencode/skills` |
| `claude` | `.claude/skills` | `~/.claude/skills` |
| `agents` | `.agents/skills` | `~/.agents/skills` |

It refuses to overwrite an existing skill directory unless you pass `--force`.
Because the whole selection is checked before anything is copied, a single
existing destination without `--force` refuses the entire batch. `install` also
supports `--dry-run` to preview and `--json` for scripting.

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

# Pi user prompts: ~/.pi/agent/prompts/<name>.md -> /catch-up
npx agentic-tools install catch-up --commands --target pi --global

# Codex CLI user skills: ~/.agents/skills/<name>/SKILL.md -> $catch-up
npx agentic-tools install clean-codebase-loop --commands --target codex --global
```

Command targets (project / global):

| Target | Project | Global | Written as |
|--------|---------|--------|------------|
| `opencode` (default) | `.opencode/commands` | `~/.config/opencode/commands` | `<name>.md` |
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
