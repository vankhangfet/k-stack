import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, rmdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { usesCursorNames } from "./cursor-names.mjs";
import { HARNESSES } from "./harnesses.mjs";
import { DOCS_DIR, adapterLine, injectAdapterLine, renderAgent, rewriteLinks } from "./transform.mjs";

export const PACKAGE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const MANIFEST = ".pstack-kit.json";

const SKIP = new Set([".DS_Store", "node_modules"]);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const toPosix = (path) => path.split(sep).join("/");

function sourceFile(root, abs) {
  return { repoPath: toPosix(relative(root, abs)), abs, executable: (statSync(abs).mode & 0o111) !== 0 };
}

/**
 * Pure: computes every file an install writes. Nothing touches the disk.
 * @returns {{base: string, files: {path: string, bytes: Buffer, executable: boolean}[], skillsDir: string, agentsDir?: string}}
 */
export function buildPlan({ harnessId, scope, base, repoRoot = PACKAGE_ROOT }) {
  const harness = HARNESSES[harnessId];
  if (!harness) throw new Error(`unknown harness: ${harnessId}`);
  const skillsRel = harness.skills;
  const skillsDir = join(base, skillsRel[scope]);
  const files = [];
  const add = (path, bytes, executable = false) => files.push({ path, bytes: Buffer.from(bytes), executable });

  const skillRoot = join(repoRoot, "skills");
  const skillNames = readdirSync(skillRoot).filter((name) => existsSync(join(skillRoot, name, "SKILL.md")));
  const line = adapterLine(harness.label, `../${DOCS_DIR}/adapter.md`);

  for (const skill of skillNames) {
    const sources = walk(join(skillRoot, skill)).map((abs) => sourceFile(repoRoot, abs));
    const mdTexts = sources.filter((f) => f.abs.endsWith(".md")).map((f) => readFileSync(f.abs, "utf8"));
    const wrap = usesCursorNames(mdTexts, skill, skillNames);
    for (const source of sources) {
      const dest = join(skillsDir, source.repoPath.slice("skills/".length));
      if (!source.abs.endsWith(".md")) {
        add(dest, readFileSync(source.abs), source.executable);
        continue;
      }
      let text = rewriteLinks(readFileSync(source.abs, "utf8"), source.repoPath, repoRoot);
      if (wrap && source.repoPath === `skills/${skill}/SKILL.md`) text = injectAdapterLine(text, line);
      add(dest, text, source.executable);
    }
  }

  const docs = join(skillsDir, DOCS_DIR);
  for (const abs of walk(join(repoRoot, "docs", "guide"))) {
    const source = sourceFile(repoRoot, abs);
    const dest = join(docs, source.repoPath.slice("docs/".length));
    add(dest, abs.endsWith(".md") ? rewriteLinks(readFileSync(abs, "utf8"), source.repoPath, repoRoot) : readFileSync(abs));
  }
  for (const name of ["README.md", "LICENSE"]) {
    const abs = join(repoRoot, name);
    add(join(docs, name), name.endsWith(".md") ? rewriteLinks(readFileSync(abs, "utf8"), name, repoRoot) : readFileSync(abs));
  }
  add(join(docs, "adapter.md"), renderAdapter(harnessId, repoRoot));

  let agentsDir;
  const agentRoot = join(repoRoot, "agents");
  const agentDir = harness.agents.kind === "skill" ? skillsDir : harness.agents[scope] && join(base, harness.agents[scope]);
  if (agentDir) {
    agentsDir = agentDir;
    for (const name of readdirSync(agentRoot).filter((f) => f.endsWith(".md")).map((f) => f.replace(/\.md$/, ""))) {
      const rendered = renderAgent({ text: readFileSync(join(agentRoot, `${name}.md`), "utf8"), name, harness, skillsRel });
      add(join(agentDir, rendered.relPath), rendered.text);
    }
  }
  return { base, files, skillsDir, agentsDir, docsDir: docs };
}

/** The harness-specific tables, followed by the rules shared by every harness. */
export function renderAdapter(harnessId, repoRoot = PACKAGE_ROOT) {
  const specific = readFileSync(join(repoRoot, "adapters", `${harnessId}.md`), "utf8");
  const common = readFileSync(join(repoRoot, "adapters", "_common.md"), "utf8");
  return `${specific.trimEnd()}\n${common}`.replaceAll("{{label}}", HARNESSES[harnessId].label);
}

function readManifest(docsDir) {
  const path = join(docsDir, MANIFEST);
  if (!existsSync(path)) return undefined;
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return undefined;
  }
}

function pruneEmptyDirs(start, stopAt) {
  let dir = start;
  while (dir.startsWith(stopAt) && dir !== stopAt) {
    if (!existsSync(dir) || readdirSync(dir).length > 0) return;
    rmdirSync(dir);
    dir = dirname(dir);
  }
}

/**
 * Writes the plan. Files from a previous pstack-kit install are replaced. A file
 * that pstack-kit did not create is never overwritten unless force is set.
 */
export function applyPlan(plan, { force = false, dryRun = false, version = "0" } = {}) {
  const previous = readManifest(plan.docsDir);
  const owned = new Set((previous?.files ?? []).map((rel) => join(plan.base, rel)));
  const conflicts = plan.files.filter(({ path }) => existsSync(path) && !owned.has(path)).map(({ path }) => path);
  if (conflicts.length > 0 && !force) {
    const shown = conflicts.slice(0, 5).map((path) => `  ${path}`).join("\n");
    const more = conflicts.length > 5 ? `\n  ...and ${conflicts.length - 5} more` : "";
    throw new Error(`refusing to overwrite ${conflicts.length} file(s) pstack-kit did not install:\n${shown}${more}\nRe-run with --force to overwrite them.`);
  }
  if (dryRun) return { written: plan.files.length, removed: owned.size };

  const next = new Set(plan.files.map(({ path }) => path));
  for (const path of owned) {
    if (!next.has(path) && existsSync(path)) {
      rmSync(path);
      pruneEmptyDirs(dirname(path), plan.base);
    }
  }
  for (const { path, bytes, executable } of plan.files) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes);
    chmodSync(path, executable ? 0o755 : 0o644);
  }
  const manifest = { name: "pstack-kit", version, files: plan.files.map(({ path }) => toPosix(relative(plan.base, path))).sort() };
  writeFileSync(join(plan.docsDir, MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`);
  return { written: plan.files.length, removed: owned.size };
}

/** Removes exactly the files a previous install recorded. Returns the count removed. */
export function uninstall({ harnessId, scope, base, dryRun = false }) {
  const harness = HARNESSES[harnessId];
  const docsDir = join(base, harness.skills[scope], DOCS_DIR);
  const manifest = readManifest(docsDir);
  if (!manifest) return 0;
  const paths = [...manifest.files.map((rel) => join(base, rel)), join(docsDir, MANIFEST)];
  if (dryRun) return paths.filter((path) => existsSync(path)).length;
  let removed = 0;
  for (const path of paths) {
    if (!existsSync(path)) continue;
    rmSync(path);
    removed++;
    pruneEmptyDirs(dirname(path), base);
  }
  return removed;
}

export function readPackageVersion() {
  return JSON.parse(readFileSync(join(PACKAGE_ROOT, "package.json"), "utf8")).version;
}
