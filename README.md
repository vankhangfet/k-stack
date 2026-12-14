# pstack-kit

pstack-kit is a fork of [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan (poteto), extended to run outside Cursor. It supports **Kiro CLI**, **Claude Code**, **Codex**, **OpenCode**, **Pi**, **Cline**, and **GitHub Copilot**, and installs with one `npx` command.

pstack is 60 skills, 2 subagents, and a guide that help an agent write less code of higher quality. `/poteto-mode` picks a playbook (bug fix, feature, refactor, perf, shipping, and 17 more), then runs the other skills as each step needs them.

## What pstack-kit adds to pstack

pstack targets Cursor, with a Claude Code adapter. pstack-kit keeps the upstream skills, agents, and guide unchanged and adds:

- An installer (`npx pstack-kit`) that copies the skills into each harness's own folder, at project or user scope, and can uninstall cleanly.
- One adapter per harness (`adapters/`) that maps Cursor tool names, subagent fields, models, paths, and Cursor-only features to that harness.
- Native agent files per harness: Markdown for Claude Code, OpenCode, Kiro, and Copilot, TOML for Codex, and skills for Pi and Cline.

## Install

```sh
npx pstack-kit install --harness kiro
npx pstack-kit install --harness claude-code,codex --scope user
npx pstack-kit install --harness all
```

Requires Node 18 or later. To install straight from GitHub instead of npm, use `npx github:vankhangfet/k-stack install --harness kiro`. Run it from your project folder for a project install, or add `--scope user` to install into your home directory. With no `--harness` in a terminal, it asks.

| Harness | `--harness` | Project install | User install | Subagents |
| --- | --- | --- | --- | --- |
| Kiro CLI | `kiro` | `.kiro/skills`, `.kiro/agents` | `~/.kiro/...` | custom agents |
| Claude Code | `claude-code` | `.claude/skills`, `.claude/agents` | `~/.claude/...` | custom agents |
| Codex | `codex` | `.agents/skills`, `.codex/agents` | `~/.agents/skills`, `~/.codex/agents` | custom agents (TOML) |
| OpenCode | `opencode` | `.opencode/skills`, `.opencode/agents` | `~/.config/opencode/...` | custom agents |
| Pi | `pi` | `.pi/skills` | `~/.pi/agent/skills` | none, agents install as skills |
| Cline | `cline` | `.cline/skills` | `~/.cline/skills` | none, agents install as skills |
| GitHub Copilot | `copilot` | `.github/skills`, `.github/agents` | `~/.copilot/skills`, `~/.copilot/agents` | custom agents |

Options: `--scope project|user`, `--dir <path>`, `--dry-run`, `--force`. Uninstall with `npx pstack-kit uninstall --harness <id>`. It removes only the files pstack-kit wrote, which it records in `pstack-docs/.pstack-kit.json`.

The installer never overwrites a file it did not create. It stops and lists the conflicts unless you pass `--force`. Re-running `install` upgrades in place.

Several harnesses also read each other's folders. OpenCode and Copilot read `.claude/skills` and `.agents/skills`, and Kiro and Pi read `.agents/skills`. Install for the harnesses you use and avoid stacking copies of the same skills in folders one harness reads twice.

## Troubleshooting

- **`ETARGET` or `404` right after a new release.** npm takes a few minutes to publish a new version everywhere. Wait, then retry. Run `npm cache clean --force` first if npx keeps the old answer, or use the GitHub command above.
- **`refusing to overwrite ... file(s) pstack-kit did not install`.** Those files already exist and are not yours to lose. Move them, or pass `--force` to overwrite them.
- **A harness does not show the skills.** Restart or reload it. Check that the folder in the table above exists in the project or home directory you installed into.
- **Duplicate skills.** More than one install is visible to the same harness. Uninstall the extra one, as described above.

## Use

1. Restart or reload the harness so it picks up the skills.
2. Run `/setup-pstack` to choose models and a reasoning budget. In Codex, type `$setup-pstack`. In Pi, type `/skill:setup-pstack`.
3. Start a task with `/poteto-mode`, for example `/poteto-mode reproduce this flaky test first, then fix it and verify`.

Not sure which skill to use? Ask `/poteto-help`. The guide is in `pstack-docs/guide/` next to the installed skills, and in [docs/guide](docs/guide/README.md) in this repository.

## What the installer does to the upstream files

- Copies each skill folder as is.
- Adds one line under the title of each skill that uses Cursor names (`Task`, `AskQuestion`, `.cursor/skills/`, and so on). The line points at `pstack-docs/adapter.md`, which maps those names to your harness: tools, subagent fields, models, paths, and Cursor-only features.
- Rewrites relative links so they still resolve in the installed layout.
- Renders the two agents (`poteto-agent`, `comment-sicko`) in each harness's native format. Their Cursor model slug and background flag are dropped. Where a harness has no subagent files (Pi, Cline), the agents install as skills that the model reads and follows itself.

Steps that need Cursor-only features (Automations, Bugbot, cloud agents) are skipped with a one-line note, as in the upstream Claude Code adapter. The upstream `benny` automation pack is not included.

## Known limits

- Adapter tool names (for example Cline's `use_skill`, Kiro's `subagent`, OpenCode's `task`) come from each harness's public documentation. Harnesses change fast, so correct `adapters/<harness>.md` if a name has drifted. A PR is welcome.
- Pi and Cline have no native subagents. Skills that fan out to parallel workers (`/swarm`, `/arena`, `/interrogate`) run their workers one at a time there.
- Per-role model routing (`/setup-pstack`) takes effect only where the harness lets a delegate pick its model. Elsewhere every delegate runs on the session model.

## Develop

```sh
npm test            # installs every harness into a temp folder and checks the result
node bin/pstack-kit.mjs install --harness kiro --dir /tmp/demo --dry-run
```

The GitHub repository is named `k-stack` and the npm package is `pstack-kit`. Layout: `skills/`, `agents/`, `docs/guide/` are upstream content. `adapters/` holds one Markdown file per harness plus `_common.md`. `lib/harnesses.mjs` is the table of install locations. `lib/install.mjs` builds and applies an install plan.

## Credits and license

pstack is by Lauren Tan (poteto) and licensed MIT. See [NOTICE.md](NOTICE.md) and [LICENSE](LICENSE). The upstream README is kept in [docs/UPSTREAM-README.md](docs/UPSTREAM-README.md).
