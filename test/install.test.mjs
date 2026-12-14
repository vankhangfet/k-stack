import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, posix, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { HARNESS_IDS, HARNESSES } from "../lib/harnesses.mjs";
import { applyPlan, buildPlan, renderAdapter, uninstall } from "../lib/install.mjs";
import { TERMS } from "../lib/cursor-names.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BIN = join(ROOT, "bin", "pstack-kit.mjs");
const tmp = () => mkdtempSync(join(tmpdir(), "pstack-kit-"));

function listFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}

const skillNames = readdirSync(join(ROOT, "skills")).filter((n) => existsSync(join(ROOT, "skills", n, "SKILL.md")));

test("every skill's frontmatter name equals its folder name", () => {
  assert.equal(skillNames.length, 60);
  for (const skill of skillNames) {
    const text = readFileSync(join(ROOT, "skills", skill, "SKILL.md"), "utf8");
    const name = text.match(/^---\n[\s\S]*?^name:\s*(.*)$/m)?.[1].trim().replace(/^["']|["']$/g, "");
    assert.equal(name, skill);
  }
});

for (const harnessId of HARNESS_IDS) {
  for (const scope of ["project", "user"]) {
    test(`${harnessId} (${scope}): installs, links resolve, uninstall leaves nothing`, () => {
      const base = tmp();
      const plan = buildPlan({ harnessId, scope, base });
      applyPlan(plan, { version: "test" });

      for (const skill of skillNames) assert.ok(existsSync(join(plan.skillsDir, skill, "SKILL.md")), skill);
      assert.ok(existsSync(join(plan.docsDir, "adapter.md")));
      assert.ok(existsSync(join(plan.docsDir, "guide", "README.md")));

      const adapter = readFileSync(join(plan.docsDir, "adapter.md"), "utf8");
      assert.ok(adapter.includes(HARNESSES[harnessId].label));
      assert.ok(!adapter.includes("{{label}}"));

      const poteto = readFileSync(join(plan.skillsDir, "poteto-mode", "SKILL.md"), "utf8");
      assert.match(poteto, new RegExp(`read \\[the ${HARNESSES[harnessId].label} adapter\\]\\(\\.\\./pstack-docs/adapter\\.md\\)`));

      // Every relative Markdown link in an installed file points at a file that exists.
      const broken = [];
      for (const file of listFiles(plan.skillsDir).filter((f) => f.endsWith(".md"))) {
        const text = readFileSync(file, "utf8");
        for (const [, href] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
          const target = href.replace(/[#?].*/, "");
          if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("/")) continue;
          if (!existsSync(resolve(dirname(file), target))) broken.push(`${file} -> ${href}`);
        }
      }
      assert.deepEqual(broken.slice(0, 5), []);

      const agentFiles = plan.files.filter((f) => /poteto-agent|comment-sicko/.test(f.path));
      assert.ok(agentFiles.length >= 2);
      for (const f of agentFiles) {
        const text = f.bytes.toString("utf8");
        assert.ok(!text.includes("claude-opus-5-5"), "model slug leaked");
        assert.ok(!text.includes("is_background"), "background flag leaked");
        assert.ok(!text.includes("~/.cursor/plugins"), "cursor discovery path leaked");
      }

      assert.ok(uninstall({ harnessId, scope, base }) > 0);
      assert.deepEqual(listFiles(base), []);
    });
  }
}

test("agent formats", () => {
  const read = (harnessId, rel) => {
    const base = tmp();
    const plan = buildPlan({ harnessId, scope: "project", base });
    return plan.files.find((f) => f.path.endsWith(rel)).bytes.toString("utf8");
  };
  assert.match(read("claude-code", "agents/poteto-agent.md"), /^---\nname: poteto-agent\ndescription: .+\n---\n/);
  assert.match(read("opencode", "agents/comment-sicko.md"), /^---\ndescription: .+\nmode: subagent\n---\n/);
  assert.match(read("copilot", "agents/poteto-agent.agent.md"), /^---\nname: poteto-agent\n/);
  const kiro = read("kiro", "agents/comment-sicko.md");
  assert.match(kiro, /tools: \["read","shell"\]/);
  assert.match(kiro, /skill:\/\/\.kiro\/skills\/\*\/SKILL\.md/);
  const toml = read("codex", "agents/poteto-agent.toml");
  assert.match(toml, /^name = "poteto-agent"\ndescription = ".+"\ndeveloper_instructions = ".+"\n$/s);
  const body = JSON.parse(toml.match(/developer_instructions = (.*)\n$/s)[1]);
  assert.match(body, /\.agents\/skills\/poteto-mode\/SKILL\.md/);
  assert.match(read("pi", "skills/poteto-agent/SKILL.md"), /disable-model-invocation: true/);
  assert.match(read("cline", "skills/comment-sicko/SKILL.md"), /^---\nname: comment-sicko\n/);
});

test("adapters cover every Cursor name that skills use", () => {
  const keys = ["`Task`", "`AskQuestion`", "todolist", "generalPurpose", "poteto-agent", "comment-sicko", "`readonly: true`", 'environment: "cloud"', "cloud_base_branch", "run_in_background", "`resume`", "file_attachments", "pstack-models", ".cursor/skills/", ".cursor/plugins/", ".cursor/rules/", "agent-transcripts", "Bugbot", "Run another pstack skill", "inherit-parent"];
  assert.ok(TERMS.length > 0);
  for (const harnessId of HARNESS_IDS) {
    const text = renderAdapter(harnessId);
    for (const key of keys) {
      const hit = text.includes(key) || text.includes(key.replaceAll("`", ""));
      assert.ok(hit, `${harnessId} adapter lacks a row for ${key}`);
    }
  }
});

test("reinstall is idempotent and removes files dropped upstream", () => {
  const base = tmp();
  const plan = buildPlan({ harnessId: "kiro", scope: "project", base });
  applyPlan(plan);
  const stale = join(plan.skillsDir, "tdd", "stale.md");
  const manifestPath = join(plan.docsDir, ".pstack-kit.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  writeFileSync(stale, "old");
  manifest.files.push(posix.join(".kiro/skills/tdd/stale.md"));
  writeFileSync(manifestPath, JSON.stringify(manifest));
  applyPlan(buildPlan({ harnessId: "kiro", scope: "project", base }));
  assert.ok(!existsSync(stale));
  assert.ok(existsSync(join(plan.skillsDir, "tdd", "SKILL.md")));
});

test("refuses to overwrite files it did not create, unless forced", () => {
  const base = tmp();
  const mine = join(base, ".kiro/skills/tdd/SKILL.md");
  mkdirSync(dirname(mine), { recursive: true });
  writeFileSync(mine, "mine");
  const plan = buildPlan({ harnessId: "kiro", scope: "project", base });
  assert.throws(() => applyPlan(plan), /refusing to overwrite/);
  assert.equal(readFileSync(mine, "utf8"), "mine");
  applyPlan(plan, { force: true });
  assert.notEqual(readFileSync(mine, "utf8"), "mine");
});

test("dry run writes nothing", () => {
  const base = tmp();
  applyPlan(buildPlan({ harnessId: "codex", scope: "project", base }), { dryRun: true });
  assert.deepEqual(listFiles(base), []);
});

test("CLI: install, list, error cases", () => {
  const base = tmp();
  const run = (...args) => execFileSync("node", [BIN, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.match(run("list"), /claude-code/);
  assert.match(run("install", "--harness", "pi,cline", "--dir", base), /Pi: write \d+ files/);
  assert.ok(existsSync(join(base, ".pi/skills/poteto-mode/SKILL.md")));
  assert.ok(existsSync(join(base, ".cline/skills/poteto-mode/SKILL.md")));
  assert.match(run("uninstall", "--harness", "all", "--dir", base), /Pi: remove/);
  assert.deepEqual(listFiles(base), []);
  assert.throws(() => run("install", "--harness", "nope", "--dir", base), (e) => /unknown harness/.test(e.stderr) && e.status === 2);
  assert.throws(() => run("install", "--dir", base), (e) => /--harness/.test(e.stderr));
  const home = tmp();
  execFileSync("node", [BIN, "install", "--harness", "kiro", "--scope", "user"], { env: { ...process.env, K_STACK_HOME: home }, stdio: "ignore" });
  assert.ok(existsSync(join(home, ".kiro/skills/poteto-mode/SKILL.md")));
});
