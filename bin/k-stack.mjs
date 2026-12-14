#!/usr/bin/env node
import { homedir } from "node:os";
import { resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { HARNESSES, HARNESS_IDS, SCOPES } from "../lib/harnesses.mjs";
import { applyPlan, buildPlan, readPackageVersion, uninstall } from "../lib/install.mjs";

const HELP = `k-stack: pstack skills and agents for Kiro CLI, Claude Code, Codex, OpenCode, Pi, Cline, and GitHub Copilot

Usage
  npx @khang087/k-stack install   [--harness <id,...|all>] [--scope project|user] [options]
  npx @khang087/k-stack uninstall [--harness <id,...|all>] [--scope project|user] [options]
  npx @khang087/k-stack list

Harness ids
${HARNESS_IDS.map((id) => `  ${id.padEnd(12)} ${HARNESSES[id].label}`).join("\n")}

Options
  --harness, -H   Comma-separated ids, or "all". Prompts when omitted in a terminal.
  --scope, -s     "project" (default) installs into the current directory.
                  "user" installs into your home directory.
  --dir <path>    Project directory for --scope project. Default: current directory.
  --dry-run       Print what would change and write nothing.
  --force         Overwrite files that k-stack did not install.
  --version, -v   Print the version.
  --help, -h      Print this help.
`;

function parseArgs(argv) {
  const opts = { _: [], harness: undefined, scope: "project", dir: process.cwd(), dryRun: false, force: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = () => {
      const next = argv[++i];
      if (next === undefined) throw new Error(`${arg} needs a value`);
      return next;
    };
    if (arg === "--harness" || arg === "-H") opts.harness = value();
    else if (arg.startsWith("--harness=")) opts.harness = arg.slice("--harness=".length);
    else if (arg === "--scope" || arg === "-s") opts.scope = value();
    else if (arg.startsWith("--scope=")) opts.scope = arg.slice("--scope=".length);
    else if (arg === "--dir") opts.dir = resolve(value());
    else if (arg.startsWith("--dir=")) opts.dir = resolve(arg.slice("--dir=".length));
    else if (arg === "--dry-run") opts.dryRun = true;
    else if (arg === "--force") opts.force = true;
    else if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--version" || arg === "-v") opts.version = true;
    else if (arg.startsWith("-")) throw new Error(`unknown option: ${arg}`);
    else opts._.push(arg);
  }
  return opts;
}

async function chooseHarnesses(spec) {
  if (spec) {
    const ids = spec === "all" ? HARNESS_IDS : spec.split(",").map((id) => id.trim()).filter(Boolean);
    const bad = ids.filter((id) => !HARNESSES[id]);
    if (bad.length > 0) throw new Error(`unknown harness: ${bad.join(", ")}. Valid: ${HARNESS_IDS.join(", ")}`);
    return [...new Set(ids)];
  }
  if (!process.stdin.isTTY) throw new Error(`pass --harness <id,...|all>. Valid: ${HARNESS_IDS.join(", ")}`);
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  HARNESS_IDS.forEach((id, i) => console.log(`  ${i + 1}) ${HARNESSES[id].label} (${id})`));
  const answer = await rl.question("Install for which harnesses? Numbers separated by commas, or 'all': ");
  rl.close();
  if (answer.trim() === "all") return HARNESS_IDS;
  const picked = answer.split(",").map((n) => HARNESS_IDS[Number(n.trim()) - 1]);
  if (picked.length === 0 || picked.some((id) => !id)) throw new Error("no valid selection");
  return [...new Set(picked)];
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.version) return console.log(readPackageVersion());
  const command = opts._[0];
  if (opts.help || !command) return console.log(HELP);
  if (command === "list") {
    for (const id of HARNESS_IDS) {
      const h = HARNESSES[id];
      console.log(`${id.padEnd(12)} skills: ${h.skills.project} | ~/${h.skills.user}`);
    }
    return;
  }
  if (command !== "install" && command !== "uninstall") throw new Error(`unknown command: ${command}`);
  if (!SCOPES.includes(opts.scope)) throw new Error(`--scope must be one of: ${SCOPES.join(", ")}`);

  const base = opts.scope === "user" ? process.env.K_STACK_HOME || homedir() : opts.dir;
  const ids = await chooseHarnesses(opts.harness);
  const verb = opts.dryRun ? "would " : "";
  let failed = false;
  for (const harnessId of ids) {
    const label = HARNESSES[harnessId].label;
    try {
      if (command === "install") {
        const plan = buildPlan({ harnessId, scope: opts.scope, base });
        const { written } = applyPlan(plan, { force: opts.force, dryRun: opts.dryRun, version: readPackageVersion() });
        console.log(`${label}: ${verb}write ${written} files to ${plan.skillsDir}${plan.agentsDir && plan.agentsDir !== plan.skillsDir ? ` and ${plan.agentsDir}` : ""}`);
      } else {
        const removed = uninstall({ harnessId, scope: opts.scope, base, dryRun: opts.dryRun });
        console.log(removed === 0 ? `${label}: nothing installed in ${base}` : `${label}: ${verb}remove ${removed} files`);
      }
    } catch (error) {
      failed = true;
      console.error(`${label}: ${error.message}`);
    }
  }
  if (failed) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`k-stack: ${error.message}`);
  process.exitCode = 2;
});
