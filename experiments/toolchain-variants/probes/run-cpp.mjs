#!/usr/bin/env node
// C++ companion probe: same pretty.cpp compiled by g++, clang++ and zig c++.
// Prints std::source_location::function_name() and typeid().name().
//
// Usage (inside the image):
//   node experiments/toolchain-variants/probes/run-cpp.mjs
//   node experiments/toolchain-variants/probes/run-cpp.mjs --out /work/experiments/toolchain-variants/results/report-cpp.json
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROBE = path.join(HERE, "cpp", "pretty.cpp");

const argv = process.argv.slice(2);
const outIdx = argv.indexOf("--out");
const reportPath = outIdx >= 0 && outIdx + 1 < argv.length ? path.resolve(argv[outIdx + 1]) : null;

const work = fs.mkdtempSync(path.join(os.tmpdir(), "toolchain-variants-cpp-"));
fs.copyFileSync(PROBE, path.join(work, "pretty.cpp"));
const env = { ...process.env, NO_COLOR: "1", CI: "1" };
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

function run(cmd, args) {
  const res = spawnSync(cmd, args, { cwd: work, env, encoding: "utf8", timeout: 120000 });
  return {
    cmd: [cmd, ...args].join(" "),
    exit: res.status === null ? 127 : res.status,
    stdout: res.stdout || "",
    stderr: res.stderr || (res.error ? String(res.error.message || res.error) : ""),
  };
}

const compilers = [
  { id: "gxx", label: "g++ 15", cmd: "g++" },
  { id: "clangxx", label: "clang++ 21", cmd: "clang++" },
  { id: "zig-cxx", label: "zig c++ 0.17.1", cmd: "zig", prefix: ["c++"] },
];

const results = [];
for (const c of compilers) {
  const bin = "bin/" + c.id;
  fs.mkdirSync(path.join(work, "bin"), { recursive: true });
  const compileArgs = [...(c.prefix || []), "-std=c++20", "pretty.cpp", "-o", bin];
  const comp = run(c.cmd, compileArgs);
  const steps = [{ cmd: comp.cmd, exit: comp.exit }];
  if (comp.stderr.trim()) steps[0].stderr = comp.stderr.trim().slice(0, 2000);
  let status = "ok";
  let stdout = "";
  let binary = null;
  if (comp.exit !== 0) {
    status = "error";
    steps[0].errorSummary = (comp.stderr.trim().split(/\r?\n/)[0] || "compile failed");
  } else {
    const runRes = run("./" + bin, []);
    const step = { cmd: "./" + bin, exit: runRes.exit };
    if (runRes.stderr.trim()) step.stderr = runRes.stderr.trim().slice(0, 2000);
    if (runRes.exit !== 0) {
      status = "error";
      step.errorSummary = runRes.stderr.trim().split(/\r?\n/)[0] || "run failed";
    }
    steps.push(step);
    stdout = runRes.stdout;
    const buf = fs.readFileSync(path.join(work, bin));
    binary = { bytes: buf.length, sha256: sha256(buf) };
  }
  results.push({
    id: c.id,
    label: c.label,
    status,
    stdout,
    stdoutBytes: Buffer.byteLength(stdout),
    stdoutSha256: status === "ok" ? sha256(stdout) : null,
    binary,
    steps,
  });
}

const ok = results.filter((r) => r.status === "ok");
const groups = [];
for (const r of ok) {
  const g = groups.find((x) => x.sha256 === r.stdoutSha256);
  if (g) g.ids.push(r.id);
  else groups.push({ sha256: r.stdoutSha256, ids: [r.id] });
}

const report = {
  experiment: "toolchain-variants/pretty-cpp",
  probe: "probes/cpp/pretty.cpp",
  probeSha256: sha256(fs.readFileSync(PROBE)),
  generatedAt: new Date().toISOString(),
  pipelines: results,
  equivalenceGroups: groups,
};
if (reportPath) {
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
}

const log = ["== toolchain-variants / pretty.cpp ==", ""];
for (const r of results) {
  const st = r.status === "ok" ? "ok   " : "error";
  const sha = r.stdoutSha256 ? r.stdoutSha256.slice(0, 12) : "-".repeat(12);
  const bin = r.binary ? "  binary " + r.binary.bytes + "B " + r.binary.sha256.slice(0, 12) : "";
  log.push("  " + st + "  " + r.id.padEnd(10) + " stdout " + String(r.stdoutBytes).padStart(4) + "B " + sha + bin);
  if (r.status === "ok") {
    for (const line of r.stdout.trimEnd().split("\n")) log.push("      " + line);
  } else {
    log.push("      " + (r.steps[r.steps.length - 1].errorSummary || ""));
  }
}
log.push("");
log.push("stdout equivalence groups:");
for (const g of groups) log.push("  " + g.sha256.slice(0, 12) + "  " + g.ids.join(", "));
if (reportPath) log.push("", "report: " + reportPath);
console.log(log.join("\n"));
