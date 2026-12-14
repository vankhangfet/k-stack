# pstack in Kiro CLI

pstack skills use Cursor names. In Kiro CLI, read this file once per session, then map each Cursor name in a skill with the tables below. `<skills>` means the folder that holds the skill folders (`.kiro/skills/` in the workspace, or `~/.kiro/skills/`). `<docs>` means `<skills>/pstack-docs/`. If a Cursor field has no row, drop it and say so. Never pass a field or value the tool schema rejects.

## Tools

| Cursor | Kiro CLI |
| --- | --- |
| `Task` | The `subagent` tool. Name the custom agent in the call. If the session has no `subagent` tool, do the work yourself, one delegate at a time. |
| `AskQuestion` | Ask in plain text and wait for the reply. |
| Open a todolist, or copy steps into the todolist tool | Use the `todo_list` tool if the session offers it. Otherwise keep the list in your reply and update it at each phase. |
| Run another pstack skill (`/name` or "the **name** skill") | Read `<skills>/<name>/SKILL.md` and follow it. When you tell the user to type it, write `/<name>`. |
| `Grep`, `Glob` | The `grep` and `glob` tools, or `rg` through the shell. |

## Subagent fields

| Cursor | Kiro CLI |
| --- | --- |
| `subagent_type: generalPurpose` | The default agent, with no custom agent name. |
| `poteto-agent`, `comment-sicko` | `poteto-agent`, `comment-sicko` (installed in `.kiro/agents/`). `comment-sicko` has only the `read` and `shell` tools. |
| The `model:` line in `poteto-agent`'s file | The installed agent has no model line, so it uses the session's model. |
| `readonly: true` | `comment-sicko`, or a default agent. The brief also says "do not edit files", and you check `git status` afterward. |
| `readonly: false` | `poteto-agent`, or a default agent. |

A subagent can run a tool only when the parent session's permissions allow it. If a delegate's call is blocked, tell the user which permission to grant. Do not work around it.

## Models

| Cursor | Kiro CLI |
| --- | --- |
| Any model slug | Omit it. Work runs on the model selected in Kiro. Say so once. |
| The `pstack-models.mdc` rule | `<docs>/pstack-models.md`. Read it at the start of a task. If the file or the role's line is missing, use the skill's default, mapped with this table. |

## setup-pstack

Follow its steps with these changes:

- Detect. Ask the user which models their Kiro CLI offers, or read them from `/model`. Do not invent model names.
- Defaults. Map each default slug with the Models table. Slugs Kiro cannot run become `inherit-parent`.
- Write. Write `<docs>/pstack-models.md` with no frontmatter, then the comment lines, the `# budget` line, and one line per role from step 5. Overwrite the whole file. Do not put the role lines in `.kiro/steering/`.

## Paths

| Cursor | Kiro CLI |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.kiro/skills/`, `~/.kiro/skills/` |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `<skills>` and `<docs>`. There is no plugin folder. |
| `.cursor/rules/*.mdc`, always-applied rules | `.kiro/steering/*.md`, or `AGENTS.md`. Kiro never reads `.mdc` files. The model rule is the exception. See Models. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | The matching file under `<skills>` or `<docs>` when it exists. Read the local copy and never fetch it. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | Session files under `~/.kiro/sessions/`. Read only the sessions for this workspace. If the folder is missing, skip the step with the one-line note. |
