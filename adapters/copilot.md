# pstack in GitHub Copilot

pstack skills use Cursor names. In GitHub Copilot (VS Code, JetBrains, Visual Studio, Copilot CLI, and the cloud agent), read this file once per session, then map each Cursor name in a skill with the tables below. `<skills>` means the folder that holds the skill folders (`.github/skills/` in the repository, or `~/.copilot/skills/`). `<docs>` means `<skills>/pstack-docs/`. If a Cursor field has no row, drop it and say so. Never pass a field or value the tool schema rejects.

## Tools

| Cursor | GitHub Copilot |
| --- | --- |
| `Task` | The session's subagent tool: `runSubagent` in VS Code, the `task` tool in Copilot CLI. Name the custom agent when the tool takes one. If the session has no subagent tool, do the work yourself, one delegate at a time. |
| `AskQuestion` | The session's question tool if it has one. Otherwise ask in plain text and wait. |
| Open a todolist, or copy steps into the todolist tool | Use the session's todo tool if it has one (`manage_todo_list` in VS Code). Otherwise keep the list in your reply and update it at each phase. |
| Run another pstack skill (`/name` or "the **name** skill") | Read `<skills>/<name>/SKILL.md` and follow it. When you tell the user to type it, write `/<name>`. |
| `Grep`, `Glob` | The session's search tools, or `rg` and `rg --files` through the terminal. |

## Subagent fields

| Cursor | GitHub Copilot |
| --- | --- |
| `subagent_type: generalPurpose` | The default agent, with no custom agent name. |
| `poteto-agent`, `comment-sicko` | `poteto-agent`, `comment-sicko` (installed in `.github/agents/` as `<name>.agent.md`). |
| The `model:` line in `poteto-agent`'s file | The installed agent has no model line, so it uses the session's model. |
| `readonly: true` | A subagent. The brief also says "do not edit files", and you check `git status` afterward. |
| `readonly: false` | A subagent with the session's tools. |

## Models

| Cursor | GitHub Copilot |
| --- | --- |
| Any model slug | Omit it. Work runs on the model the user picked in Copilot. Say so once. |
| The `pstack-models.mdc` rule | `<docs>/pstack-models.md`. Read it at the start of a task. If the file or the role's line is missing, use the skill's default, mapped with this table. |

## setup-pstack

Follow its steps with these changes:

- Detect. Ask the user which models their Copilot plan offers. Do not invent model names.
- Defaults. Map each default slug with the Models table. Slugs Copilot cannot run become `inherit-parent`.
- Write. Write `<docs>/pstack-models.md` with no frontmatter, then the comment lines, the `# budget` line, and one line per role from step 5. Overwrite the whole file. Do not put the role lines in `.github/copilot-instructions.md`.

## Paths

| Cursor | GitHub Copilot |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.github/skills/`, `~/.copilot/skills/` |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `<skills>` and `<docs>`. There is no plugin folder. |
| `.cursor/rules/*.mdc`, always-applied rules | `.github/copilot-instructions.md`, or `AGENTS.md`. Copilot never reads `.mdc` files. The model rule is the exception. See Models. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | The matching file under `<skills>` or `<docs>` when it exists. Read the local copy and never fetch it. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | Copilot CLI keeps sessions under `~/.copilot/session-state/`. VS Code keeps chat sessions in its workspace storage. If neither is readable, skip the step with the one-line note. |
