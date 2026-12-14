// One entry per supported harness. Paths are relative to the project directory
// (scope "project") or the home directory (scope "user"). All locations were
// checked against each harness's documentation.
//
// agents.kind selects how the two bundled subagents are written:
//   claude   Markdown + YAML frontmatter (name, description)
//   opencode Markdown + YAML frontmatter (description, mode: subagent)
//   copilot  <name>.agent.md (name, description)
//   kiro     Markdown + YAML frontmatter (name, description, tools, resources)
//   codex    TOML (name, description, developer_instructions)
//   skill    The harness has no native subagent files, so each agent is
//            installed as a skill the model can read and follow in-thread.

export const HARNESSES = {
  "claude-code": {
    label: "Claude Code",
    skills: { project: ".claude/skills", user: ".claude/skills" },
    agents: { kind: "claude", project: ".claude/agents", user: ".claude/agents", ext: ".md" },
  },
  codex: {
    label: "Codex",
    skills: { project: ".agents/skills", user: ".agents/skills" },
    agents: { kind: "codex", project: ".codex/agents", user: ".codex/agents", ext: ".toml" },
  },
  opencode: {
    label: "OpenCode",
    skills: { project: ".opencode/skills", user: ".config/opencode/skills" },
    agents: { kind: "opencode", project: ".opencode/agents", user: ".config/opencode/agents", ext: ".md" },
  },
  pi: {
    label: "Pi",
    skills: { project: ".pi/skills", user: ".pi/agent/skills" },
    agents: { kind: "skill" },
  },
  cline: {
    label: "Cline",
    skills: { project: ".cline/skills", user: ".cline/skills" },
    agents: { kind: "skill" },
  },
  copilot: {
    label: "GitHub Copilot",
    skills: { project: ".github/skills", user: ".copilot/skills" },
    agents: { kind: "copilot", project: ".github/agents", user: ".copilot/agents", ext: ".agent.md" },
  },
  kiro: {
    label: "Kiro CLI",
    skills: { project: ".kiro/skills", user: ".kiro/skills" },
    agents: { kind: "kiro", project: ".kiro/agents", user: ".kiro/agents", ext: ".md" },
  },
};

export const HARNESS_IDS = Object.keys(HARNESSES);
export const SCOPES = ["project", "user"];
