# pstack in Pi

pstack skills use Cursor names. In Pi, read this file once per session, then map each Cursor name in a skill with the tables below. `<skills>` means the folder that holds the skill folders (`.pi/skills/` in the project, or `~/.pi/agent/skills/`). `<docs>` means `<skills>/pstack-docs/`. If a Cursor field has no row, drop it and say so. Never pass a field or value the tool schema rejects.

Pi has no built-in subagents, todo tool, question tool, or plan mode. The tables below replace each with plain behavior.

## Tools

| Cursor | Pi |
| --- | --- |
| `Task` | Pi has no subagent tool. Run the delegate's work yourself, one delegate at a time, in this session. For a delegate that must not share your context, run `pi -p "<brief>"` through the shell tool and read its output. |
| `AskQuestion` | Ask in plain text and wait for the reply. |
| Open a todolist, or copy steps into the todolist tool | Keep the list in your reply, with the playbook steps copied in verbatim, and update it at each phase. |
| Run another pstack skill (`/name` or "the **name** skill") | Read `<skills>/<name>/SKILL.md` and follow it. When you tell the user to type it, write `/skill:<name>`. |
| `Grep`, `Glob` | `rg` and `rg --files` through the bash tool. |

## Subagent fields

| Cursor | Pi |
| --- | --- |
| `subagent_type: generalPurpose` | Work in this session, as in `Task` above. |
| `poteto-agent`, `comment-sicko` | Installed as skills: read `<skills>/poteto-agent/SKILL.md` or `<skills>/comment-sicko/SKILL.md` and follow it as that agent. |
| The `model:` line in `poteto-agent`'s file | The installed skill has no model line. |
| `readonly: true` | Do not edit files, and check `git status` afterward. |
| `readonly: false` | Work normally. |

## Models

| Cursor | Pi |
| --- | --- |
| Any model slug | Omit it. Work runs on the session model. Say so once. To use another model for a delegate that runs through `pi -p`, pass the user's chosen model with Pi's `--model` option. |
| The `pstack-models.mdc` rule | `<docs>/pstack-models.md`. Read it at the start of a task. If the file or the role's line is missing, use the skill's default, mapped with this table. |

## setup-pstack

Follow its steps with these changes:

- Detect. Ask the user which models their Pi has configured. Do not invent model names.
- Defaults. Map each default slug with the Models table. Slugs Pi cannot run become `inherit-parent`.
- Write. Write `<docs>/pstack-models.md` with no frontmatter, then the comment lines, the `# budget` line, and one line per role from step 5. Overwrite the whole file. Do not put the role lines in `AGENTS.md`.

## Paths

| Cursor | Pi |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.pi/skills/`, `~/.pi/agent/skills/` |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `<skills>` and `<docs>`. There is no plugin folder. |
| `.cursor/rules/*.mdc`, always-applied rules | `AGENTS.md`. Pi never reads `.mdc` files. The model rule is the exception. See Models. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | The matching file under `<skills>` or `<docs>` when it exists. Read the local copy and never fetch it. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | Session files under `~/.pi/agent/sessions/`, in the folder for this workspace. If the folder is missing, skip the step with the one-line note. |
