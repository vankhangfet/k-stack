# pstack in OpenCode

pstack skills use Cursor names. In OpenCode, read this file once per session, then map each Cursor name in a skill with the tables below. `<skills>` means the folder that holds the skill folders (`.opencode/skills/` in the project, or `~/.config/opencode/skills/`). `<docs>` means `<skills>/pstack-docs/`. If a Cursor field has no row, drop it and say so. Never pass a field or value the tool schema rejects.

## Tools

| Cursor | OpenCode |
| --- | --- |
| `Task` | The `task` tool. Its subagent argument takes the agent name. |
| `AskQuestion` | The `question` tool. If the session does not offer it, ask in plain text. |
| Open a todolist, or copy steps into the todolist tool | Use `todowrite`. Copy the playbook steps in verbatim and update the status at each phase. |
| Run another pstack skill (`/name` or "the **name** skill") | Load it with the `skill` tool by its folder name. If that tool refuses it, read `<skills>/<name>/SKILL.md` and follow it. |
| `Grep`, `Glob` | The `grep` and `glob` tools. |

## Subagent fields

| Cursor | OpenCode |
| --- | --- |
| `subagent_type: generalPurpose` | `subagent_type: "general"` |
| `poteto-agent`, `comment-sicko` | `poteto-agent`, `comment-sicko` (installed in `.opencode/agents/` with `mode: subagent`). |
| The `model:` line in `poteto-agent`'s file | The installed agent has no model line, so it inherits the parent session's model. |
| `readonly: true` | `subagent_type: "explore"`. The brief also says "do not edit files", and you check `git status` afterward. |
| `readonly: false` | `general`. |

## Models

| Cursor | OpenCode |
| --- | --- |
| `claude-*`, `gemini-*`, `grok-*`, `gpt-*` slugs | Omit the model setting. The delegate inherits the parent session's model. Say so once. |
| The `pstack-models.mdc` rule | `<docs>/pstack-models.md`. Read it at the start of a task. If the file or the role's line is missing, use the skill's default, mapped with this table. |

## setup-pstack

Follow its steps with these changes:

- Detect. Read the provider and model list the user's OpenCode offers, or ask. Do not invent model names.
- Defaults. Map each default slug with the Models table. Slugs OpenCode cannot run become `inherit-parent`.
- Write. Write `<docs>/pstack-models.md` with no frontmatter, then the comment lines, the `# budget` line, and one line per role from step 5. Overwrite the whole file. Do not put the role lines in `AGENTS.md`.

## Paths

| Cursor | OpenCode |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.opencode/skills/`, `~/.config/opencode/skills/` |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `<skills>` and `<docs>`. There is no plugin folder. |
| `.cursor/rules/*.mdc`, always-applied rules | `AGENTS.md`. OpenCode never reads `.mdc` files. The model rule is the exception. See Models. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | The matching file under `<skills>` or `<docs>` when it exists. Read the local copy and never fetch it. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | Run `opencode session list`, then `opencode export <sessionID>` for each session in this workspace. If the command is missing, skip the step with the one-line note. |
