## Instruction layers and memory

Instructions come in three layers: this global file, the homerepo `AGENTS.md` (the folder that holds all repositories), and the project `AGENTS.md`. When they conflict, the project wins over the homerepo, and the homerepo wins over this file.

Keep project memory in the repository, not only in private agent memory (`~/.claude`, `~/.codex`): the next session can be a different agent that cannot read it. If a project has a `NOTES.md`, read it before you start and update it before you stop.
