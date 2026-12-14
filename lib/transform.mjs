import { existsSync } from "node:fs";
import { join, posix } from "node:path";

export const REPO_URL = "https://github.com/vankhangfet/k-stack";
export const DOCS_DIR = "pstack-docs";
export const UPSTREAM_URL = "https://github.com/cursor/plugins/blob/main/pstack";

const LINK = /\]\(([^)\s]+)\)/g;
const H1 = /^(# .*)\n+/m;

/**
 * Maps a repo-relative path to its path inside an installed skills directory,
 * or undefined when the install does not carry that file.
 */
export function installedPath(repoPath) {
  if (repoPath.startsWith("skills/")) return repoPath.slice("skills/".length);
  if (repoPath.startsWith("docs/guide/") || repoPath === "docs/guide") {
    return `${DOCS_DIR}/${repoPath.slice("docs/".length)}`;
  }
  if (repoPath === "README.md" || repoPath === "LICENSE") return `${DOCS_DIR}/${repoPath}`;
  return undefined;
}

/**
 * Rewrites relative Markdown links so they still resolve after the layout
 * changes from the repo (skills/, docs/guide/) to an installed skills directory.
 * Links to files the install leaves out point at GitHub instead.
 */
export function rewriteLinks(text, repoPath, repoRoot) {
  const here = installedPath(repoPath);
  if (!here) return text;
  return text.replace(LINK, (link, href) => {
    const hashAt = href.search(/[#?]|$/);
    const target = href.slice(0, hashAt);
    const tail = href.slice(hashAt);
    if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("/")) return link;
    const resolved = posix.join(posix.dirname(repoPath), target).replace(/\/$/, "");
    // Upstream's Claude Code adapter is replaced by this install's adapter.
    if (resolved === "docs/harness/claude-code.md") {
      return `](${posix.relative(posix.dirname(here), `${DOCS_DIR}/adapter.md`)}${tail})`;
    }
    // The benny automation pack is not bundled, so point at upstream.
    if (resolved.startsWith("automations/")) return `](${UPSTREAM_URL}/${resolved}${tail})`;
    if (resolved.startsWith("..") || !existsSync(join(repoRoot, resolved))) return link;
    const mapped = installedPath(resolved);
    const keepSlash = target.endsWith("/") ? "/" : "";
    if (!mapped) return `](${REPO_URL}/blob/main/${resolved}${tail})`;
    const rel = posix.relative(posix.dirname(here), mapped) || ".";
    return `](${rel}${keepSlash}${tail})`;
  });
}

export function injectAdapterLine(text, line) {
  return H1.test(text) ? text.replace(H1, `$1\n\n${line}\n\n`) : text;
}

export function adapterLine(label, relPath) {
  return (
    `In ${label}, read [the ${label} adapter](${relPath}) once per session before you follow this skill. ` +
    `It maps the Cursor names in pstack skills to ${label}.`
  );
}

export function parseFrontmatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) return { fields: {}, body: text };
  const fields = {};
  for (const line of match[1].split("\n")) {
    const kv = line.match(/^([A-Za-z_-]+):\s*(.*)$/);
    if (kv) fields[kv[1]] = kv[2].trim();
  }
  return { fields, body: match[2].replace(/^\n+/, "") };
}

const unquote = (value) => value.replace(/^(["'])(.*)\1$/, "$2");

const READ_ONLY_KIRO_TOOLS = { "comment-sicko": ["read", "shell"] };

const DISCOVERY = /With no path, before any other work, search[\s\S]*?stop and tell your parent\./;

/**
 * Renders one upstream agent file for a harness.
 * @param {{text: string, name: string, harness: object, scope: string, skillsRel: {project: string, user: string}}} input
 * @returns {{relPath: string, text: string}} path relative to the agents directory (or skills directory for kind "skill")
 */
export function renderAgent({ text, name, harness, skillsRel }) {
  const { fields, body: rawBody } = parseFrontmatter(text);
  const description = fields.description ?? "";
  const kind = harness.agents.kind;
  const adapterPaths = `\`${skillsRel.project}/${DOCS_DIR}/adapter.md\` in the project, or \`~/${skillsRel.user}/${DOCS_DIR}/adapter.md\``;
  let body = rawBody.replace(
    DISCOVERY,
    `With no path, read \`${skillsRel.project}/poteto-mode/SKILL.md\` in the project, or \`~/${skillsRel.user}/poteto-mode/SKILL.md\` when the project copy is missing. ` +
      "Your skill catalog may hide this skill, so a missing catalog entry does not mean pstack is absent. " +
      "If neither file exists, stop and tell your parent.",
  );
  const line =
    `In ${harness.label}, read the adapter at ${adapterPaths} when the project copy is missing, once before you start. ` +
    `It maps the Cursor names in pstack skills to ${harness.label}.`;
  body = injectAdapterLine(body, line);

  switch (kind) {
    case "claude":
      return { relPath: `${name}.md`, text: `---\nname: ${name}\ndescription: ${description}\n---\n\n${body}` };
    case "opencode":
      return {
        relPath: `${name}.md`,
        text: `---\ndescription: ${description}\nmode: subagent\n---\n\n${body}`,
      };
    case "copilot":
      return {
        relPath: `${name}.agent.md`,
        text: `---\nname: ${name}\ndescription: ${description}\n---\n\n${body}`,
      };
    case "kiro": {
      const tools = READ_ONLY_KIRO_TOOLS[name] ?? ["*"];
      const resources = [`skill://${skillsRel.project}/*/SKILL.md`, `skill://~/${skillsRel.user}/*/SKILL.md`];
      return {
        relPath: `${name}.md`,
        text:
          `---\nname: ${name}\ndescription: ${description}\n` +
          `tools: ${JSON.stringify(tools)}\nresources:\n${resources.map((r) => `  - "${r}"`).join("\n")}\n---\n\n${body}`,
      };
    }
    case "codex":
      return {
        relPath: `${name}.toml`,
        text:
          `name = ${JSON.stringify(name)}\n` +
          `description = ${JSON.stringify(unquote(description))}\n` +
          `developer_instructions = ${JSON.stringify(body)}\n`,
      };
    case "skill":
      return {
        relPath: `${name}/SKILL.md`,
        text: `---\nname: ${name}\ndescription: ${description}\ndisable-model-invocation: true\n---\n\n${body}`,
      };
    default:
      throw new Error(`unknown agent kind: ${kind}`);
  }
}
