#!/usr/bin/env node
// Driver for the toolchain-variants experiment image.
// Runs the same probe source through each runtime/transpiler, compares stdout
// byte-for-byte, saves compiled artifacts, and writes a JSON report.
//
// Usage (inside the image):
//   node experiments/toolchain-variants/probes/run-probes.mjs
//   node experiments/toolchain-variants/probes/run-probes.mjs --out /work/experiments/toolchain-variants/results/report.json
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROBES = ["selfprint.ts", "selfprint-strip.ts"];
const PRESET_TS = "/opt/toolchains/js/node_modules/@babel/preset-typescript";

const argv = process.argv.slice(2);
function argValue(name) {
  const i = argv.indexOf(name);
  return i >= 0 && i + 1 < argv.length ? argv[i + 1] : null;
}
const outArg = argValue("--out");
const reportPath = outArg ? path.resolve(outArg) : null;
const keepArtifactsDir = reportPath ? path.join(path.dirname(reportPath), "artifacts") : null;

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "toolchain-variants-"));

const env = {
  ...process.env,
  NO_COLOR: "1",
  CI: "1",
  DENO_NO_UPDATE_CHECK: "1",
};

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const firstLine = (s) => (s || "").trim().split(/\r?\n/)[0] || "";

function errorSummary(text) {
  const lines = (text || "").trim().split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const hit = lines.find((l) => /(Error|error:|not supported|ERR_)/.test(l));
  return hit || lines[lines.length - 1] || "";
}

function runStep(cmd, args, cwd) {
  const res = spawnSync(cmd, args, { cwd, env, encoding: "utf8", timeout: 120000, maxBuffer: 16 * 1024 * 1024 });
  return {
    cmd: [cmd, ...args].join(" "),
    exit: res.status === null ? 127 : res.status,
    error: res.error ? String(res.error.message || res.error) : undefined,
    stdout: res.stdout || "",
    stderr: (res.stderr || "") + (res.error ? "\n" + String(res.error.message || res.error) : ""),
  };
}

// ---- version metadata (outside the probe sources) ----
const versionChecks = [
  ["node", "node", ["--version"]],
  ["npm", "npm", ["--version"]],
  ["bun", "bun", ["--version"]],
  ["deno", "deno", ["--version"]],
  ["zig", "zig", ["version"]],
  ["gcc", "gcc", ["--version"]],
  ["clang", "clang", ["--version"]],
  ["tcc", "tcc", ["-v"]],
  ["tsc", "tsc", ["--version"]],
  ["esbuild", "esbuild", ["--version"]],
  ["swc", "swc", ["--version"]],
  ["tsx", "tsx", ["--version"]],
  ["babel", "babel", ["--version"]],
];
const versions = {};
for (const [name, cmd, args] of versionChecks) {
  const r = spawnSync(cmd, args, { env, encoding: "utf8", timeout: 60000 });
  const text = ((r.stdout || "") + "\n" + (r.stderr || "")).trim();
  versions[name] = { text: text.split(/\r?\n/).filter((l) => l && !/^=+$/.test(l)).slice(0, 2).join(" | ") };
}

const SWCRC = JSON.stringify(
  {
    jsc: {
      parser: { syntax: "typescript", tsx: false, decorators: false },
      target: "es2022",
    },
    module: { type: "es6" },
  },
  null,
  2,
) + "\n";

function makePipelines(probe) {
  const base = probe.replace(/\.ts$/, "");
  return [
    { id: "bun-run", label: "bun run (native TS)", kind: "run", run: ["bun", ["run", probe]] },
    {
      id: "bun-build-node",
      label: "bun build --target=node",
      kind: "compile",
      compile: ["bun", ["build", probe, "--target=node", "--outfile", "out/bun-build-node.mjs"]],
      artifact: "out/bun-build-node.mjs",
    },
    {
      id: "bun-build-node-min",
      label: "bun build --target=node --minify",
      kind: "compile",
      compile: ["bun", ["build", probe, "--target=node", "--minify", "--outfile", "out/bun-build-node-min.mjs"]],
      artifact: "out/bun-build-node-min.mjs",
    },
    { id: "deno-run", label: "deno run (native TS)", kind: "run", run: ["deno", ["run", probe]] },
    { id: "node-native", label: "node (native TS, strip-only)", kind: "run", run: ["node", [probe]] },
    { id: "tsx-run", label: "tsx (esbuild loader)", kind: "run", run: ["tsx", [probe]] },
    {
      id: "tsc-node",
      label: "tsc --target es2022",
      kind: "compile",
      compile: ["tsc", [probe, "--target", "es2022", "--module", "esnext", "--outDir", "out"]],
      artifact: "out/" + base + ".js",
    },
    {
      id: "esbuild-node",
      label: "esbuild --target=es2022",
      kind: "compile",
      compile: ["esbuild", [probe, "--outfile=out/esbuild-node.mjs", "--format=esm", "--target=es2022"]],
      artifact: "out/esbuild-node.mjs",
    },
    {
      id: "esbuild-node-min",
      label: "esbuild --minify --target=es2022",
      kind: "compile",
      compile: ["esbuild", [probe, "--outfile=out/esbuild-node-min.mjs", "--format=esm", "--target=es2022", "--minify"]],
      artifact: "out/esbuild-node-min.mjs",
    },
    {
      id: "swc-node",
      label: "swc (.swcrc, es2022)",
      kind: "compile",
      compile: ["swc", [probe, "-o", "out/swc-node.mjs", "--config-file", ".swcrc"]],
      artifact: "out/swc-node.mjs",
    },
    {
      id: "babel-node",
      label: "babel preset-typescript",
      kind: "compile",
      compile: [
        "babel",
        [probe, "--out-file", "out/babel-node.mjs", "--extensions", ".ts", "--no-babelrc", "--presets", PRESET_TS],
      ],
      artifact: "out/babel-node.mjs",
    },
  ];
}

function lineDiff(aText, bText) {
  const a = aText.split("\n");
  const b = bText.split("\n");
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push("  " + a[i]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push("- " + a[i]);
      i++;
    } else {
      out.push("+ " + b[j]);
      j++;
    }
  }
  while (i < n) out.push("- " + a[i++]);
  while (j < m) out.push("+ " + b[j++]);
  return out;
}

function compactDiff(base, other) {
  const lines = lineDiff(base.stdout, other.stdout);
  const changedIdx = lines.map((l, i) => (l.startsWith("  ") ? -1 : i)).filter((i) => i >= 0);
  if (!changedIdx.length) return "(identical)";
  const keep = new Set();
  for (const i of changedIdx) {
    for (let k = Math.max(0, i - 2); k <= Math.min(lines.length - 1, i + 2); k++) keep.add(k);
  }
  const out = [];
  let last = -1;
  for (let i = 0; i < lines.length; i++) {
    if (!keep.has(i)) continue;
    if (last >= 0 && i > last + 1) out.push("  ...");
    out.push(lines[i]);
    last = i;
  }
  return out.join("\n");
}

const probeReports = [];
for (const probe of PROBES) {
  const probePath = path.join(HERE, probe);
  const base = probe.replace(/\.ts$/, "");
  const work = path.join(workRoot, base);
  fs.mkdirSync(path.join(work, "out"), { recursive: true });
  fs.copyFileSync(probePath, path.join(work, probe));
  fs.writeFileSync(path.join(work, ".swcrc"), SWCRC);

  const results = [];
  for (const p of makePipelines(probe)) {
    const steps = [];
    let stdout = "";
    let status = "ok";
    let artifact = null;

    if (p.kind === "run") {
      const r = runStep(p.run[0], p.run[1], work);
      const step = { cmd: r.cmd, exit: r.exit };
      if (r.stderr.trim()) step.stderr = r.stderr.trim().slice(0, 4000);
      if (r.exit !== 0) {
        status = "error";
        step.errorSummary = errorSummary(r.stderr || r.stdout);
      }
      steps.push(step);
      stdout = r.stdout;
    } else {
      const c = runStep(p.compile[0], p.compile[1], work);
      const cstep = { cmd: c.cmd, exit: c.exit };
      if (c.stderr.trim()) cstep.stderr = c.stderr.trim().slice(0, 4000);
      if (c.exit !== 0) {
        status = "error";
        cstep.errorSummary = errorSummary(c.stderr || c.stdout);
      }
      steps.push(cstep);
      if (status !== "error") {
        const r = runStep("node", [p.artifact], work);
        const rstep = { cmd: r.cmd, exit: r.exit };
        if (r.stderr.trim()) rstep.stderr = r.stderr.trim().slice(0, 4000);
        if (r.exit !== 0) {
          status = "error";
          rstep.errorSummary = errorSummary(r.stderr || r.stdout);
        }
        steps.push(rstep);
        if (status === "ok") stdout = r.stdout;
        else stdout = r.stdout;
      }
    }

    if (p.artifact && status === "ok") {
      const artPath = path.join(work, p.artifact);
      if (fs.existsSync(artPath)) {
        const buf = fs.readFileSync(artPath);
        artifact = { file: path.basename(artPath), bytes: buf.length, sha256: sha256(buf) };
        if (keepArtifactsDir) {
          const dest = path.join(keepArtifactsDir, base, p.id);
          fs.mkdirSync(dest, { recursive: true });
          fs.writeFileSync(path.join(dest, path.basename(artPath)), buf);
        }
      }
    }

    results.push({
      id: p.id,
      label: p.label,
      kind: p.kind,
      status,
      exit: steps[steps.length - 1]?.exit ?? null,
      stdout,
      stdoutBytes: Buffer.byteLength(stdout),
      stdoutSha256: status === "ok" ? sha256(stdout) : null,
      artifact,
      steps,
    });
  }

  const ok = results.filter((r) => r.status === "ok");
  const groups = [];
  for (const r of ok) {
    const g = groups.find((x) => x.sha === r.stdoutSha256);
    if (g) g.ids.push(r.id);
    else groups.push({ sha: r.stdoutSha256, ids: [r.id] });
  }
  const baseRun = ok.find((r) => r.id === "bun-run") || ok[0] || null;
  const diffs = baseRun
    ? ok.slice(1).map((r) => ({
        base: baseRun.id,
        other: r.id,
        identical: r.stdoutSha256 === baseRun.stdoutSha256,
        diff: r.stdoutSha256 === baseRun.stdoutSha256 ? "" : compactDiff(baseRun, r),
      }))
    : [];

  probeReports.push({
    probe,
    probeSha256: sha256(fs.readFileSync(probePath)),
    pipelines: results,
    equivalenceGroups: groups.map((g) => ({ sha256: g.sha, ids: g.ids })),
    diffs,
  });
}

const report = {
  experiment: "toolchain-variants",
  generatedAt: new Date().toISOString(),
  versions,
  probes: probeReports,
};

if (reportPath) {
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
}

const log = [];
log.push("== toolchain-variants ==");
log.push("");
log.push("versions:");
for (const [name, v] of Object.entries(versions)) log.push("  " + name.padEnd(8) + " " + v.text);

for (const pr of probeReports) {
  log.push("");
  log.push("### " + pr.probe + "  sha256 " + pr.probeSha256.slice(0, 12));
  log.push("pipelines:");
  for (const r of pr.pipelines) {
    const st = r.status === "ok" ? "ok   " : "error";
    const sha = r.stdoutSha256 ? r.stdoutSha256.slice(0, 12) : "-".repeat(12);
    const art = r.artifact ? "  artifact " + String(r.artifact.bytes).padStart(4) + "B " + r.artifact.sha256.slice(0, 12) : "";
    const last = r.steps[r.steps.length - 1];
    const err = r.status === "ok" ? "" : "  " + (last.errorSummary || "");
    log.push("  " + st + "  " + r.id.padEnd(22) + " stdout " + String(r.stdoutBytes).padStart(4) + "B " + sha + art + err);
  }
  log.push("");
  log.push("stdout equivalence groups:");
  for (const g of pr.equivalenceGroups) log.push("  " + g.sha256.slice(0, 12) + "  " + g.ids.join(", "));
  log.push("");
  const baseId = pr.diffs[0]?.base || "(no successful pipeline)";
  log.push("differences vs " + baseId + ":");
  for (const d of pr.diffs) {
    if (d.identical) continue;
    log.push("");
    log.push("--- " + d.other + " ---");
    log.push(d.diff);
  }
}
if (reportPath) {
  log.push("");
  log.push("report: " + reportPath);
  log.push("artifacts: " + keepArtifactsDir);
}
console.log(log.join("\n"));
