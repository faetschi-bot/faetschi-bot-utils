# Install pstack

[pstack](https://github.com/cursor/plugins/tree/main/pstack) is Lauren Tan's
collection of agent skills, subagents, and principles for rigorous engineering
work. `poteto-mode` is the entry point: it picks a playbook, routes to the other
skills as steps need them, and frames replies for the reader. The pack includes
skills for code review, investigation, prose cleanup, TDD, and parallel work.

This guide documents upstream installation. It does not vendor pstack or its
skills.

## Requirements

- Cursor, Claude Code, Codex, OpenCode, or Antigravity (`agy`).
- Network access to fetch the `cursor/plugins` GitHub repository.
- pstack is MIT licensed.

Upstream ships a Cursor build (`pstack/`) and a Claude Code build
(`harness/pstack/claude-code/`). Codex, OpenCode, and Antigravity have no
upstream adapter. The steps below for those agents install the Claude Code
build, so their command names and tool names may differ from the upstream docs.

## Install in Cursor

Run this in a Cursor chat:

```
/add-plugin pstack
```

## Install in Claude Code

Run these in a Claude Code session:

```
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

Or from a shell:

```bash
claude plugin marketplace add cursor/plugins
claude plugin install pstack@cursor-plugins
```

Claude Code prefixes plugin commands and agents with the plugin namespace.
Where upstream writes `/poteto-mode`, `/setup-pstack`, or `/poteto-help`, use
`/pstack:poteto-mode`, `/pstack:setup-pstack`, and `/pstack:poteto-help`. The
[Claude Code adapter](https://github.com/cursor/plugins/blob/main/pstack/docs/harness/claude-code.md)
maps the other Cursor names.

Claude Code leaves auto-update off for third-party marketplaces, so pstack
stays on the installed version until you update it. To turn auto-update on, run
`/plugin`, open the **marketplaces** tab, select `cursor-plugins`, and choose
**enable auto-update**.

## Install in Codex

Codex reads the same marketplace. Run:

```bash
codex plugin marketplace add cursor/plugins
codex plugin add pstack@cursor-plugins
```

The install uses the Claude Code build. Codex has no upstream adapter, so check
which skill names Codex exposes before you rely on `poteto-mode` or the
`pstack:` names.

## Install in OpenCode

OpenCode does not install from the `cursor/plugins` marketplace. Copy the
skills and agents into your OpenCode config by hand:

```bash
git clone --depth 1 https://github.com/cursor/plugins.git cursor-plugins
mkdir -p ~/.config/opencode/agents
cp -r cursor-plugins/harness/pstack/claude-code/skills/. ~/.config/opencode/skills/
cp cursor-plugins/harness/pstack/claude-code/agents/*.md ~/.config/opencode/agents/
```

On Windows, use `%USERPROFILE%\.config\opencode` for `~/.config/opencode`.

## Install in Antigravity

Antigravity installs from a local folder. Clone the repository, then install the
Claude Code build with `agy`:

```bash
git clone --depth 1 https://github.com/cursor/plugins.git cursor-plugins
agy plugin install cursor-plugins/harness/pstack/claude-code
```

The install skips the `poteto-agent` agent. `agy plugin validate` on the same
folder reports `Invalid model tier claude-opus-5-5-xhigh-fast`, so that agent
does not load. The other 60 skills and `comment-sicko` do.

## Install through the agentic-tools TUI

Run `npx agentic-tools install`, keep Claude Code or Codex CLI selected as a
provider, move to the `Optional` group at the end of the skills and commands
list, and toggle `pstack` on. The TUI runs the plugin commands shown above for
each selected supported provider. Claude Code honors the TUI scope (`project`
writes `.claude/settings.json`; `global` uses `user` scope); Codex plugins
install at user scope. It needs the matching `claude` or `codex` CLI on `PATH`
and network access. Other providers skip `pstack` in the TUI; use the Cursor,
OpenCode, or Antigravity steps above.

## Verify the install

Restart the agent session if the plugin does not appear.

| Agent | Check |
|-------|-------|
| Cursor | The `/` menu lists `poteto-mode`; `/poteto-help` responds. |
| Claude Code | `claude plugin list` shows `pstack@cursor-plugins` enabled, or `/plugin` lists it as installed; `/pstack:poteto-help` responds. |
| Codex | `codex plugin list` shows `pstack@cursor-plugins` as `installed, enabled`. |
| OpenCode | `~/.config/opencode/skills/poteto-mode/SKILL.md` exists and the skill appears in the skill list. |
| Antigravity | `agy plugin list` shows `pstack` enabled. |

A plugin that does not appear in the agent's menu or plugin list is not
installed.

## Get started

1. Run `/setup-pstack` in Cursor or `/pstack:setup-pstack` in Claude Code. Pick
   a reasoning budget and the models each role should use. In Claude Code this
   writes `~/.claude/rules/pstack-models.md`.
2. Run `/poteto-mode` in Cursor or `/pstack:poteto-mode` in Claude Code for any
   task that needs rigor, and describe the task in the same message.
3. Run `/poteto-help` or `/pstack:poteto-help` when you are unsure which skill
   fits.

In Cursor, keeping `poteto-mode` attached across turns works by picking it from
the `/` menu and pressing Option+Enter on macOS or Alt+Enter on Windows. Plain
Enter attaches it to one message only.

`cursor-team-kit` is a separate plugin in the same marketplace. Install it
alongside pstack if you also want `/deslop`, `control-cli`, or `control-ui`;
those skills are not bundled with pstack.

In Claude Code, Cursor-only features such as Cursor Automations, Bugbot, and
Cursor cloud agents are skipped with a one-line note instead of failing the
task.

## Update and remove

- Claude Code manual update: `claude plugin update pstack@cursor-plugins`, then
  restart Claude Code to apply it.
- Claude Code remove: `claude plugin uninstall pstack@cursor-plugins`, or remove
  it in `/plugin`.
- Codex update: `codex plugin marketplace upgrade cursor-plugins` refreshes the
  marketplace snapshot. Remove and add the plugin again to apply it.
- Codex remove: `codex plugin remove pstack@cursor-plugins`.
- OpenCode update: pull the clone again and repeat the `cp` steps. Remove by
  deleting the copied skill and agent folders from `~/.config/opencode`.
- Antigravity update: pull the clone and run `agy plugin install` again. Remove
  with `agy plugin uninstall pstack`.
- Cursor update and remove: use Cursor's plugin manager.

Sources: [cursor/plugins pstack](https://github.com/cursor/plugins/tree/main/pstack) ·
[Claude Code adapter](https://github.com/cursor/plugins/blob/main/pstack/docs/harness/claude-code.md)
