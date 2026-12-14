
## Rules that hold in every harness

| Cursor | {{label}} |
| --- | --- |
| `run_in_background: true` | Omit. When two or more delegates are independent, start them in the same turn so they run side by side. |
| `resume` | Start a new delegate and paste the earlier result into its brief. |
| `file_attachments` | List the paths in the brief. |
| `environment: "cloud"` | Make an isolated checkout with `git worktree add <dir> <branch-or-commit>` and tell the worker to work only there. Name the branch or commit. |
| `environment: "local"` | Omit. |
| `cloud_base_branch: <b>` | Tell the worker to check out `<b>` first. |
| `model: inherit-parent`, `auto`, or no model | Omit any model setting. The delegate runs on the session model. |
| A model slug the harness cannot select | Omit the model setting, run on the session model, and say so in one line. |

## Cursor-only features

{{label}} has no Cursor Automations, Bugbot, Cursor cloud agents, or built-in PR tool. When a step needs one, put one line in your reply, `Skipped in {{label}}: <step>. <reason>.`, then go on to the next step. Do not stop, ask, or retry. When a later step needs what the skipped step made, such as a URL or a key, leave a placeholder and name it in the line.

| Cursor | {{label}} |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, and `SendToUser` secret requests | Skip with the line. |
| Bugbot | Bugbot comments on a GitHub PR are ordinary review threads, so triage them with the forge command that the step gives. Skip a step that starts, waits for, or configures Bugbot when the PR has no Bugbot check or comment. |
| Cursor cloud agents | `environment: "cloud"` maps to a worktree, as above. Skip a step that needs the cloud agent itself, such as its dashboard status or its own machine. |
| A built-in PR tool | Use the forge command that the step gives, such as `gh pr create`. That is not a skip, so write no line. |
