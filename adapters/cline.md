# pstack in Cline

pstack skills use Cursor names. In Cline, read this file once per session, then map each Cursor name in a skill with the tables below. `<skills>` means the folder that holds the skill folders (`.cline/skills/` in the workspace, or `~/.cline/skills/`). `<docs>` means `<skills>/pstack-docs/`. If a Cursor field has no row, drop it and say so. Never pass a field or value the tool schema rejects.

## Tools

| Cursor | Cline |
| --- | --- |
| `Task` | Use Cline's subagent tool only when your build offers it and the work is read-only research. Cline subagents cannot be named custom agents, so put the whole brief in the call. For every other delegate, do the work yourself in this task, one delegate at a time. |
| `AskQuestion` | `ask_followup_question`. |
| Open a todolist, or copy steps into the todolist tool | Keep the checklist in the task progress list if your Cline has one. Otherwise keep it in your reply, with the playbook steps copied in verbatim, and update it at each phase. |
| Run another pstack skill (`/name` or "the **name** skill") | Activate it with Cline's `use_skill` tool by its folder name. If that is unavailable, read `<skills>/<name>/SKILL.md` and follow it. |
| `Grep`, `Glob` | `search_files` and `list_files`. |

## Subagent fields

| Cursor | Cline |
| --- | --- |
| `subagent_type: generalPurpose` | Work in this task, as in `Task` above. |
| `poteto-agent`, `comment-sicko` | Installed as skills: activate `poteto-agent` or `comment-sicko` and follow it as that agent. |
| The `model:` line in `poteto-agent`'s file | The installed skill has no model line. |
| `readonly: true` | Do not edit files, and check `git status` afterward. |
| `readonly: false` | Work normally. |

## Models

| Cursor | Cline |
| --- | --- |
| Any model slug | Omit it. Work runs on the model selected in Cline. Say so once. |
| The `pstack-models.mdc` rule | `<docs>/pstack-models.md`. Read it at the start of a task. If the file or the role's line is missing, use the skill's default, mapped with this table. |

## setup-pstack

Follow its steps with these changes:

- Detect. Ask the user which models their Cline provider offers. Do not invent model names.
- Defaults. Map each default slug with the Models table. Slugs Cline cannot run become `inherit-parent`.
- Write. Write `<docs>/pstack-models.md` with no frontmatter, then the comment lines, the `# budget` line, and one line per role from step 5. Overwrite the whole file. Do not put the role lines in `.clinerules`.

## Paths

| Cursor | Cline |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.cline/skills/`, `~/.cline/skills/` |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `<skills>` and `<docs>`. There is no plugin folder. |
| `.cursor/rules/*.mdc`, always-applied rules | `.clinerules/` (a Markdown file per rule), or `AGENTS.md`. Cline never reads `.mdc` files. The model rule is the exception. See Models. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | The matching file under `<skills>` or `<docs>` when it exists. Read the local copy and never fetch it. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | Task history under `~/.cline/data/tasks/<task-id>/`. If it is missing, skip the step with the one-line note. |
