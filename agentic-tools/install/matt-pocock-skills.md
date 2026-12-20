# Matt Pocock skills

This guide covers the skills vendored from [mattpocock/skills](https://github.com/mattpocock/skills). They ship with `agentic-tools`, so no separate network installer is needed after cloning this repository.

## Install every skill from a fresh checkout

From the root of the `faetschi-bot-utils` clone, install the full collection into the shared Agent Skills directory:

```bash
node agentic-tools/bin/agentic-tools.mjs install --all --root agentic-tools --target agents --global
```

This copies every `agentic-tools/skills/*` directory, including all Matt Pocock skills, into `~/.agents/skills`. The `agents` target is useful for Codex and other tools that read the shared Agent Skills directory. To install into the current project instead, omit `--global`; to use another supported directory, pass `--target opencode` or `--target claude`.

Check the available skills before installing with:

```bash
node agentic-tools/bin/agentic-tools.mjs list --root agentic-tools
```

If the destination already contains any selected skill, the installer refuses the full operation. Review the existing skills and rerun with `--force` only when replacing them is intended.

## Included upstream collection

The upstream skills are vendored at the commit recorded in each skill's `NOTICE.md`. They include these groups:

- **Engineering:** `ask-matt`, `code-review`, `codebase-design`, `diagnosing-bugs`, `domain-modeling`, `grill-with-docs`, `implement-spec`, `implement`, `improve-codebase-architecture`, `pr`, `prototype`, `research`, `retro`, `setup-matt-pocock-skills`, `tdd`, `to-spec`, `to-tickets`, `triage`, `wayfinder`, `wizard`.
- **Productivity:** `grill-me`, `grilling`, `handoff`, `teach`, `to-questionnaire`, `wait-what`, `writing-for-agents`.
- **In progress:** `claude-handoff`, `ea`, `loop-me`, `perfect-docs`, `setup-ts-deep-modules`, `software-factory`, `writing-beats`, `writing-fragments`, `writing-shape`.
- **Miscellaneous:** `git-guardrails-claude-code`, `migrate-to-shoehorn`, `scaffold-exercises`.

The upstream `setup-matt-pocock-skills` skill explains Matt's setup flow for the original plugin and installer. Skills installed from this vendored snapshot are files managed by this repository; use the update steps below to refresh them.

## Update the vendored skills

To update, copy each directory containing an upstream `SKILL.md` under `skills/` into `agentic-tools/skills/`, preserving the directory contents and the skill's directory name. Refresh each skill's `NOTICE.md` with the new upstream commit and include the upstream MIT `LICENSE` file in every installed skill directory. Keep source files unchanged except for broken relative links to illustrative examples and the `description` frontmatter, which is rewritten to lead with a trigger (`Use when ...`). `agentic-tools doctor` must pass after copying and flags any model-invoked description that lost its trigger.

Record the upstream commit in the PR and update the collection above if skill names or groups change. The upstream collection is [MIT licensed](https://github.com/mattpocock/skills/blob/main/LICENSE).
