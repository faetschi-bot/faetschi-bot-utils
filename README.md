# faetschi-bot-utils

Small, reusable utilities for [@faetschi-bot](https://github.com/faetschi-bot).

[![License](https://img.shields.io/github/license/faetschi-bot/faetschi-bot-utils?color=blue)](./LICENSE)
[![Security policy](https://img.shields.io/badge/security-policy-blue.svg)](./SECURITY.md)
[![Contributing](https://img.shields.io/badge/contributing-guide-blue.svg)](./CONTRIBUTING.md)
[![Open issues](https://img.shields.io/github/issues/faetschi-bot/faetschi-bot-utils)](https://github.com/faetschi-bot/faetschi-bot-utils/issues)
[![Stars](https://img.shields.io/github/stars/faetschi-bot/faetschi-bot-utils?color=eac54f)](https://github.com/faetschi-bot/faetschi-bot-utils/stargazers)

> **Using an AI coding agent?** Start at [`AGENTS.md`](./AGENTS.md), which links
> each tool's own agent guide.

## Tools

Each tool is versioned and released independently. The badges link to that
tool's CI runs and release history, so the table doubles as a status board:

| Utility | Description | CI | Version | First command |
|---------|-------------|:--:|:-------:|---------------|
| [`🛠️ agentic-tools`](./agentic-tools) | Reusable prompts, skills, and slash commands for AI coding agents | [![agentic-tools CI](https://img.shields.io/github/actions/workflow/status/faetschi-bot/faetschi-bot-utils/ci-agentic-tools.yml?branch=main&label=)](https://github.com/faetschi-bot/faetschi-bot-utils/actions/workflows/ci-agentic-tools.yml) | [![agentic-tools version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Ffaetschi-bot%2Ffaetschi-bot-utils%2Fmain%2Fagentic-tools%2Fpackage.json&query=%24.version&label=&color=blue)](https://github.com/faetschi-bot/faetschi-bot-utils/releases?q=agentic-tools) | `npx agentic-tools list` |
| [`📸 visual-shot`](./visual-shot) | Reproducible headless-Chromium screenshots for PR review, with no-root provisioning | [![visual-shot CI](https://img.shields.io/github/actions/workflow/status/faetschi-bot/faetschi-bot-utils/ci-visual-shot.yml?branch=main&label=)](https://github.com/faetschi-bot/faetschi-bot-utils/actions/workflows/ci-visual-shot.yml) | [![visual-shot version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Ffaetschi-bot%2Ffaetschi-bot-utils%2Fmain%2Fvisual-shot%2Fpackage.json&query=%24.version&label=&color=blue)](https://github.com/faetschi-bot/faetschi-bot-utils/releases?q=visual-shot) | `npx visual-shot setup` |
| [`📦 outbound`](./outbound) | Clean, PR-based release changelogs: verify release hygiene and scaffold GitHub release categories | [![outbound CI](https://img.shields.io/github/actions/workflow/status/faetschi-bot/faetschi-bot-utils/ci-outbound.yml?branch=main&label=)](https://github.com/faetschi-bot/faetschi-bot-utils/actions/workflows/ci-outbound.yml) | [![outbound version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Ffaetschi-bot/faetschi-bot-utils%2Fmain%2Foutbound%2Fpackage.json&query=%24.version&label=&color=blue)](https://github.com/faetschi-bot/faetschi-bot-utils/releases?q=outbound) | `npx outbound init` |
| [`💬 mention-agent`](./mention-agent) | Turn `@mentions` in issues and pull requests into AI agent runs — comment, or commit to the same PR | [![mention-agent CI](https://img.shields.io/github/actions/workflow/status/faetschi-bot/faetschi-bot-utils/ci-mention-agent.yml?branch=main&label=)](https://github.com/faetschi-bot/faetschi-bot-utils/actions/workflows/ci-mention-agent.yml) | [![mention-agent version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Ffaetschi-bot%2Ffaetschi-bot-utils%2Fmain%2Fmention-agent%2Fpackage.json&query=%24.version&label=&color=blue)](https://github.com/faetschi-bot/faetschi-bot-utils/releases?q=mention-agent) | `npx mention-agent setup --mention @example-bot` |
| [`🔎 session-search`](./session-search) | Lexical search over local AI coding-agent session history (OpenCode and Pi) | [![session-search CI](https://img.shields.io/github/actions/workflow/status/faetschi-bot/faetschi-bot-utils/ci-session-search.yml?branch=main&label=)](https://github.com/faetschi-bot/faetschi-bot-utils/actions/workflows/ci-session-search.yml) | [![session-search version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Ffaetschi-bot%2Ffaetschi-bot-utils%2Fmain%2Fsession-search%2Fpackage.json&query=%24.version&label=&color=blue)](https://github.com/faetschi-bot/faetschi-bot-utils/releases?q=session-search) | `npx session-search doctor --json` |
| [`🧩 pi-collection`](./pi-collection) | Install a curated set of Pi and OMP extensions through each harness's own installer | [![pi-collection CI](https://img.shields.io/github/actions/workflow/status/faetschi-bot/faetschi-bot-utils/ci-pi-collection.yml?branch=main&label=)](https://github.com/faetschi-bot/faetschi-bot-utils/actions/workflows/ci-pi-collection.yml) | [![pi-collection version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Ffaetschi-bot%2Ffaetschi-bot-utils%2Fmain%2Fpi-collection%2Fpackage.json&query=%24.version&label=&color=blue)](https://github.com/faetschi-bot/faetschi-bot-utils/releases?q=pi-collection) | `npx pi-collection doctor --json` |
| [`🔌 opencode-collection`](./opencode-collection) | Install a curated set of OpenCode plugins through OpenCode's own plugin manager | [![opencode-collection CI](https://img.shields.io/github/actions/workflow/status/faetschi-bot/faetschi-bot-utils/ci-opencode-collection.yml?branch=main&label=)](https://github.com/faetschi-bot/faetschi-bot-utils/actions/workflows/ci-opencode-collection.yml) | [![opencode-collection version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Ffaetschi-bot%2Ffaetschi-bot-utils%2Fmain%2Fopencode-collection%2Fpackage.json&query=%24.version&label=&color=blue)](https://github.com/faetschi-bot/faetschi-bot-utils/releases?q=opencode-collection) | `npx opencode-collection doctor --json` |

Each utility is self-contained and independently released as a **GitHub Release
tarball**. No npm registry account or 2FA is needed. All tools require **Node
20+**. See each tool's README for installation, verification, and usage details.

## Releasing a tool

Each tool is versioned and released independently. **Releases are automatic on
merge:** bump `"version"` in `<tool>/package.json`, commit, and merge to `main`.
The matching workflow (`.github/workflows/release-<tool>.yml`) resolves the
version, and if it has not been released yet, runs `npm pack` and creates the
`<tool>-v<version>` tag and GitHub Release. The same workflow then refreshes the
moving `<tool>-latest` release, whose stable `<tool>.tgz` asset backs the install
URLs above. Re-merging without a version bump is a no-op. Do not push tags by
hand.

To release a tool, bump its `<tool>/package.json` and merge:

```bash
# visual-shot    -> .../releases/tag/visual-shot-v<version>
# outbound       -> .../releases/tag/outbound-v<version>
# agentic-tools  -> .../releases/tag/agentic-tools-v<version>
# session-search -> .../releases/tag/session-search-v<version>
# pi-collection  -> .../releases/tag/pi-collection-v<version>
# opencode-collection -> .../releases/tag/opencode-collection-v<version>
```

## Adding a new tool

1. Create `<tool>/` with a `package.json` (`name`, `version`, `bin`, `files`,
   `license`, `engines`) and the tool's files. Keep it self-contained.
2. Copy an existing release workflow (e.g. `release-outbound.yml`) to
   `.github/workflows/release-<tool>.yml` and change the `working-directory`,
   the `<tool>/**` path filter, and the tag prefix to `<tool>`. Add a matching
   `ci-<tool>.yml` too.
3. Release by bumping `<tool>/package.json` and merging to `main` (see above).
