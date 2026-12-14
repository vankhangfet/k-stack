# Notice

pstack-kit packages the skills, agents, and guide from [pstack](https://github.com/cursor/plugins/tree/main/pstack) (version 0.15.51, commit `0a7e681`) by Lauren Tan (poteto), MIT licensed. The upstream license is in `LICENSE`.

Changes in this repository:

- `lib/`, `bin/`, `adapters/`, and `test/` are new. They install the upstream files into seven agent harnesses.
- Upstream `skills/`, `agents/`, and `docs/guide/` are unchanged. The installer rewrites relative links and adds one adapter line to skills that use Cursor names, in the installed copy only.
- The upstream `benny` automation pack is left out. It runs only on Cursor Automations.
- The upstream README is kept as `docs/UPSTREAM-README.md`.
