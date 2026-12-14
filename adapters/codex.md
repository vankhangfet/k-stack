# pstack in Codex

pstack skills use Cursor names. In Codex, read this file once per session, then map each Cursor name in a skill with the tables below. `<skills>` means the folder that holds the skill folders (`.agents/skills/` in the repository, or `~/.agents/skills/`). `<docs>` means `<skills>/pstack-docs/`. If a Cursor field has no row, drop it and say so. Never pass a field or value the tool schema rejects.

## Tools

| Cursor | Codex |
| --- | --- |
| `Task` | Ask Codex to spawn the named custom agent, for example "spawn `poteto-agent` with this brief". Codex only spawns a subagent when you ask for one. |
| `AskQuestion` | Ask in plain text and wait. Use `request_user_input` only when the session offers it. |
| Open a todolist, or copy steps into the todolist tool | Use `update_plan`. Copy the playbook steps in verbatim and update the status at each phase. |
| Run another pstack skill (`/name` or "the **name** skill") | Read `<skills>/<name>/SKILL.md` and follow it. When you tell the user to type it, write `$<name>`. |
| `Grep`, `Glob` | `rg` and `rg --files` through the shell tool. |

## Subagent fields

| Cursor | Codex |
| --- | --- |
| `subagent_type: generalPurpose` | A default Codex subagent with no custom agent name. |
| `poteto-agent`, `comment-sicko` | `poteto-agent`, `comment-sicko` (installed in `.codex/agents/` as TOML files). |
| The `model:` line in `poteto-agent`'s file | The installed agent has no model line, so it runs on the session model. |
| `readonly: true` | A default subagent. The brief also says "do not edit files", and you check `git status` afterward. |
| `readonly: false` | A default subagent with the session's sandbox and approvals. |

## Models

| Cursor | Codex |
| --- | --- |
| `claude-*`, `gemini-*`, `grok-*` slugs | Omit the model setting. The delegate runs on the session model. Say so once. |
| `gpt-<version>-<effort>` | Use it only when the user's Codex offers that model. Set reasoning effort through the custom agent's `model_reasoning_effort`, never in the brief. Otherwise omit it. |
| The `pstack-models.mdc` rule | `<docs>/pstack-models.md`. Read it at the start of a task. If the file or the role's line is missing, use the skill's default, mapped with this table. |

## setup-pstack

Follow its steps with these changes:

- Detect. Ask the user which models their Codex offers, or read the model list from the session. Do not invent model names.
- Defaults. Map each default slug with the Models table. Slugs that Codex cannot run become `inherit-parent`.
- Write. Write `<docs>/pstack-models.md` with no frontmatter, then the comment lines, the `# budget` line, and one line per role from step 5. Overwrite the whole file. Do not put the role lines in `AGENTS.md`.

## Paths

| Cursor | Codex |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.agents/skills/`, `~/.agents/skills/` |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `<skills>` and `<docs>`. There is no plugin folder. |
| `.cursor/rules/*.mdc`, always-applied rules | `AGENTS.md`. Codex never reads `.mdc` files. The model rule is the exception. See Models. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | The matching file under `<skills>` or `<docs>` when it exists. Read the local copy and never fetch it. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | `~/.codex/sessions/<year>/<month>/<day>/rollout-*.jsonl`. Pick the files whose recorded working directory is this workspace. If the folder is missing, skip the step with the one-line note. |
