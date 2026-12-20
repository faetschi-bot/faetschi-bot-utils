# Install pstack

[pstack](https://github.com/cursor/plugins/tree/main/pstack) is Lauren Tan's
collection of agent skills, subagents, and principles for rigorous engineering
work. `poteto-mode` is the entry point: it picks a playbook, routes to the other
skills as steps need them, and frames replies for the reader. The pack includes
skills for code review, investigation, prose cleanup, TDD, and parallel work.

This guide documents upstream installation. It does not vendor pstack or its
skills.

## Requirements

- Cursor, or Claude Code with plugin marketplace support.
- Network access to fetch the `cursor/plugins` GitHub marketplace.
- pstack is MIT licensed.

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

## Verify the install

Restart the agent session if the plugin does not appear.

| Agent | Check |
|-------|-------|
| Cursor | The `/` menu lists `poteto-mode`; `/poteto-help` responds. |
| Claude Code | `claude plugin list` shows `pstack@cursor-plugins` enabled, or `/plugin` lists it as installed; `/pstack:poteto-help` responds. |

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
- Cursor update and remove: use Cursor's plugin manager.

Sources: [cursor/plugins pstack](https://github.com/cursor/plugins/tree/main/pstack) ·
[Claude Code adapter](https://github.com/cursor/plugins/blob/main/pstack/docs/harness/claude-code.md)
