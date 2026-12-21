#!/usr/bin/env node
// Self-contained smoke tests for selfprint (works locally and inside the image).
// Run: node experiments/toolchain-variants/cli/test/smoke.mjs
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.resolve(HERE, "..", "selfprint.mjs");
const FIXTURES = path.join(HERE, "fixtures");
const REPO_ROOT = path.resolve(HERE, "..", "..", "..", "..");
const PROBES = path.join(REPO_ROOT, "experiments", "toolchain-variants", "probes");
const QUINE = path.join(FIXTURES, "quine.js");
const QUINE_NO_EOL = path.join(FIXTURES, "quine-no-eol.js");

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

function runCli(args) {
  const res = spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8", timeout: 180000, maxBuffer: 64 * 1024 * 1024 });
  return { status: res.status, stdout: res.stdout || "", stderr: res.stderr || "" };
}

let failed = 0;
let passed = 0;
function check(name, cond, detail) {
  if (cond) {
    passed++;
    console.log("ok   " + name);
  } else {
    failed++;
    console.log("FAIL " + name + (detail ? " -- " + detail : ""));
  }
}

// ---- basic meta / usage ----
const ver = runCli(["--version"]);
check("--version exits 0 and names selfprint", ver.status === 0 && /^selfprint \d+\.\d+\.\d+/.test(ver.stdout), ver.stdout + ver.stderr);
const help = runCli(["--help"]);
check("--help lists commands", help.status === 0 && ["portrait", "check", "quine", "list"].every((c) => help.stdout.includes(c)));

const list = runCli(["list", "--json"]);
let listJson = null;
try {
  listJson = JSON.parse(list.stdout);
} catch {
  // handled below
}
check("list --json parses with 11 pipelines", list.status === 0 && listJson && listJson.pipelines.length === 11);
const availableIds = listJson ? listJson.pipelines.filter((p) => p.available).map((p) => p.id) : [];
const allAvailable = availableIds.length === 11;

// ---- usage errors ----
check("check without --expect exits 2", runCli(["check", QUINE]).status === 2);
check("unknown command exits 2", runCli(["bogus", QUINE]).status === 2);
check("missing file exits 2", runCli(["portrait", path.join(FIXTURES, "no-such-file.ts")]).status === 2);
check("unknown pipeline id exits 2", runCli(["portrait", QUINE, "--only", "nope"]).status === 2);

// ---- portrait on the quine fixture ----
const srcQuine = fs.readFileSync(QUINE);
const srcSha = sha256(srcQuine);
const portrait = runCli(["portrait", QUINE, "--json", "--diff-lines", "0"]);
let portraitJson = null;
try {
  portraitJson = JSON.parse(portrait.stdout);
} catch {
  // handled below
}
check("portrait --json parses", portrait.status === 0 && portraitJson && portraitJson.pipelines.length > 0);
if (portraitJson) {
  const node = portraitJson.pipelines.find((p) => p.id === "node-native");
  check("portrait: node-native output equals fixture source", Boolean(node && node.status === "ok" && node.stdoutSha256 === srcSha));
}

// ---- check ----
const singleCheck = runCli(["check", QUINE, "--expect", "node-native"]);
check("check single pipeline passes", singleCheck.status === 0 && /^PASS:/.test(singleCheck.stdout.split("\n").filter(Boolean).pop() || ""), singleCheck.stdout.slice(-300));
if (availableIds.includes("deno-run")) {
  const twoCheck = runCli(["check", QUINE, "--expect", "node-native,deno-run", "--json"]);
  let two = null;
  try {
    two = JSON.parse(twoCheck.stdout);
  } catch {
    // handled below
  }
  check("check node-native,deno-run agrees on quine.js", twoCheck.status === 0 && two && two.check.pass === true && two.check.groups.length === 1);
}

// ---- quine ----
const q = runCli(["quine", QUINE, "--json", "--diff-lines", "0"]);
let qJson = null;
try {
  qJson = JSON.parse(q.stdout);
} catch {
  // handled below
}
check("quine --json: node-native reproduces quine.js", q.status === 0 && qJson && qJson.quine.anyPass === true && qJson.quine.results.find((r) => r.id === "node-native").pass === true);
const noEolStrict = runCli(["quine", QUINE_NO_EOL, "--json", "--diff-lines", "0"]);
let neStrict = null;
try {
  neStrict = JSON.parse(noEolStrict.stdout);
} catch {
  // handled below
}
check("quine strict: no-EOL fixture fails because console.log adds LF", noEolStrict.status === 1 && neStrict && neStrict.quine.results.find((r) => r.id === "node-native").pass === false);
const noEolLenient = runCli(["quine", QUINE_NO_EOL, "--ignore-trailing-newline", "--require", "node-native", "--json", "--diff-lines", "0"]);
let neLenient = null;
try {
  neLenient = JSON.parse(noEolLenient.stdout);
} catch {
  // handled below
}
check("quine --ignore-trailing-newline --require node-native passes", noEolLenient.status === 0 && neLenient && neLenient.quine.passed === true && neLenient.quine.results.find((r) => r.id === "node-native").pass === true);

// ---- full-matrix assertions (only when all 11 pipelines are available) ----
if (allAvailable) {
  const selfprint = path.join(PROBES, "selfprint.ts");
  const strip = path.join(PROBES, "selfprint-strip.ts");
  if (fs.existsSync(selfprint)) {
    const p1 = runCli(["portrait", selfprint, "--json", "--diff-lines", "0"]);
    const j1 = JSON.parse(p1.stdout);
    const byId = new Map(j1.pipelines.map((x) => [x.id, x]));
    check("portrait selfprint.ts: 9 equivalence groups", p1.status === 0 && j1.equivalenceGroups.length === 9);
    check("portrait selfprint.ts: bun-run equals bun-build-node (d07e4c11bbe1)", byId.get("bun-run").stdoutSha256 === byId.get("bun-build-node").stdoutSha256 && byId.get("bun-run").stdoutSha256.startsWith("d07e4c11bbe1"));
    check("portrait selfprint.ts: node-native errors on enum", byId.get("node-native").status === "error" && /TypeScript enum is not supported/.test(byId.get("node-native").steps.at(-1).errorSummary || ""));

    const p2 = runCli(["portrait", strip, "--json", "--diff-lines", "0"]);
    const j2 = JSON.parse(p2.stdout);
    const byId2 = new Map(j2.pipelines.map((x) => [x.id, x]));
    check("portrait selfprint-strip.ts: 7 equivalence groups", p2.status === 0 && j2.equivalenceGroups.length === 7);
    check("portrait selfprint-strip.ts: node-native keeps column positions with spaces (b187e6b24ca0)", byId2.get("node-native").stdoutSha256.startsWith("b187e6b24ca0"));

    const qFull = runCli(["quine", QUINE, "--json", "--diff-lines", "0"]);
    const jq = JSON.parse(qFull.stdout);
    const passMap = new Map(jq.quine.results.map((r) => [r.id, r.pass]));
    const expectedPass = ["bun-run", "bun-build-node", "deno-run", "node-native", "tsx-run", "tsc-node", "esbuild-node", "babel-node"];
    const expectedFail = ["bun-build-node-min", "esbuild-node-min", "swc-node"];
    check(
      "quine.js is a real quine under exactly 8/11 pipelines",
      qFull.status === 0 &&
        expectedPass.every((id) => passMap.get(id) === true) &&
        expectedFail.every((id) => passMap.get(id) === false) &&
        jq.quine.anyPass === true &&
        jq.quine.allPass === false,
    );
    const qReq = runCli(["quine", QUINE, "--require", "node-native,swc-node", "--json", "--diff-lines", "0"]);
    check("quine --require fails when swc-node does not reproduce the source", qReq.status === 1);
  }
}

console.log("");
console.log((failed === 0 ? "PASS" : "FAIL") + ": " + passed + " passed, " + failed + " failed (" + availableIds.length + "/11 pipelines available)");
process.exit(failed === 0 ? 0 : 1);
