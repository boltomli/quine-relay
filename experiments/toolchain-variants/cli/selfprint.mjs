#!/usr/bin/env node
// selfprint -- same source file, many toolchains, no detection code.
// Runs a single TS/JS file through every available pipeline and compares
// what Function.prototype.toString() (and the emitted JS) looks like.
//
// Commands: portrait | check | quine | list
// Zero dependencies; Node >= 18. See --help.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const VERSION = "0.1.0";
const SELF = fileURLToPath(import.meta.url);
const VALID_EXT = new Set([".ts", ".mts", ".cts", ".js", ".mjs", ".cjs"]);
const CONTAINER_CLI = "/opt/selfprint/selfprint.mjs";
const STEP_TIMEOUT_MS = 120000;
const MAX_BUFFER = 64 * 1024 * 1024;

const USAGE = [
  "selfprint " + VERSION + " -- the same file through every toolchain, no detection code",
  "",
  "Usage:",
  "  selfprint <command> [file] [options]",
  "",
  "Commands:",
  "  portrait <file>   Show each toolchain's Function.prototype.toString() view, artifacts and diffs",
  "  check <file>      Require --expect pipelines to be available and produce byte-identical stdout",
  "  quine <file>      Check whether <file> reproduces its own source bytes under each toolchain",
  "  list              List pipelines and whether their tools are available in this environment",
  "",
  "Options:",
  "  --only <ids>                  Comma-separated pipeline ids to run (portrait, quine)",
  "  --expect <ids|all>            check: pipelines that must agree (required)",
  "  --require <ids|all>           quine: pipelines that must reproduce the source exactly",
  "                                (default: pass when at least one pipeline does)",
  "  --base <id>                   portrait: baseline pipeline for diffs (default: first ok pipeline)",
  "  --diff-lines <n>              Max diff lines printed per pipeline (default 60; 0 = no diff output)",
  "  --ignore-trailing-newline     quine: ignore one trailing LF/CRLF difference",
  "  --json                        Print one JSON document to stdout instead of human output",
  "  --save-artifacts <dir>        Copy emitted JS artifacts to <dir>/<pipeline>/",
  "  --keep-temp                   Keep the temporary work directory (printed for debugging)",
  "  --image <name>                Run inside this container image (file must be under cwd)",
  "  --runtime <auto|wslc|docker>  Container runtime for --image (default: auto)",
  "  -h, --help                    Show this help",
  "  -V, --version                 Show version",
  "",
  "Supported files: .ts .mts .cts .js .mjs .cjs (single self-contained file, no JSX/imports).",
  "Pipelines: bun-run, bun-build-node, bun-build-node-min, deno-run, node-native, tsx-run,",
  "           tsc-node, esbuild-node, esbuild-node-min, swc-node, babel-node",
  "",
  "Exit codes: 0 ok/pass, 1 mismatch/failure (or no pipeline ok), 2 usage/input error.",
].join("\n");

// ---------------------------------------------------------------------------
// small utilities
// ---------------------------------------------------------------------------
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const shortSha = (s) => (s ? s.slice(0, 12) : "-".repeat(12));

function fail(message, code = 2) {
  process.stderr.write("selfprint: " + message + "\n");
  process.exit(code);
}

class UsageError extends Error {}

function splitList(value) {
  return String(value)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseArgs(argv) {
  const opts = {
    only: null,
    expect: null,
    require: null,
    base: null,
    diffLines: 60,
    json: false,
    saveArtifacts: null,
    keepTemp: false,
    ignoreTrailingNewline: false,
    image: null,
    runtime: "auto",
    help: false,
    version: false,
  };
  let command = null;
  let file = null;
  const valueOpts = new Set(["--only", "--expect", "--require", "--base", "--diff-lines", "--save-artifacts", "--image", "--runtime"]);
  for (let i = 0; i < argv.length; i++) {
    let token = argv[i];
    if (token === "-h" || token === "--help") {
      opts.help = true;
      continue;
    }
    if (token === "-V" || token === "--version") {
      opts.version = true;
      continue;
    }
    if (token === "--json") {
      opts.json = true;
      continue;
    }
    if (token === "--keep-temp") {
      opts.keepTemp = true;
      continue;
    }
    if (token === "--ignore-trailing-newline") {
      opts.ignoreTrailingNewline = true;
      continue;
    }
    let name = token;
    let inlineValue = null;
    if (token.startsWith("--") && token.includes("=")) {
      const idx = token.indexOf("=");
      name = token.slice(0, idx);
      inlineValue = token.slice(idx + 1);
    }
    if (valueOpts.has(name)) {
      let value = inlineValue;
      if (value === null) {
        i++;
        if (i >= argv.length) throw new UsageError("missing value for " + name);
        value = argv[i];
      }
      switch (name) {
        case "--only":
          opts.only = splitList(value);
          break;
        case "--expect":
          opts.expect = value;
          break;
        case "--require":
          opts.require = value;
          break;
        case "--base":
          opts.base = value;
          break;
        case "--diff-lines": {
          const n = Number(value);
          if (!Number.isInteger(n) || n < 0) throw new UsageError("--diff-lines expects a non-negative integer");
          opts.diffLines = n;
          break;
        }
        case "--save-artifacts":
          opts.saveArtifacts = value;
          break;
        case "--image":
          opts.image = value;
          break;
        case "--runtime":
          if (!["auto", "wslc", "docker"].includes(value)) throw new UsageError("--runtime must be auto, wslc or docker");
          opts.runtime = value;
          break;
      }
      continue;
    }
    if (token.startsWith("-")) throw new UsageError("unknown option " + token);
    if (!command) command = token;
    else if (!file) file = token;
    else throw new UsageError("unexpected argument " + token);
  }
  return { command, file, opts };
}

// ---------------------------------------------------------------------------
// binary discovery
// ---------------------------------------------------------------------------
const binCache = new Map();

function resolveBinary(name) {
  if (binCache.has(name)) return binCache.get(name);
  const found = findBinary(name);
  binCache.set(name, found);
  return found;
}

function findBinary(name) {
  const isWin = process.platform === "win32";
  const exts = isWin ? ["", ...String(process.env.PATHEXT || ".EXE;.CMD;.BAT;.COM").split(";").filter(Boolean)] : [""];
  const dirs = String(process.env.PATH || "").split(path.delimiter).filter(Boolean);
  const candidates = [];
  if (name.includes("/") || name.includes("\\")) {
    candidates.push(name);
  } else {
    for (const dir of dirs) {
      for (const ext of exts) candidates.push(path.join(dir, name + ext));
    }
  }
  for (const cand of candidates) {
    try {
      const st = fs.statSync(cand);
      if (st.isFile()) return cand;
    } catch {
      // ignore
    }
  }
  return null;
}

function findBabelPreset() {
  const env = process.env.SELFPRINT_BABEL_PRESET;
  if (env) {
    const p = path.resolve(env);
    if (fs.existsSync(p)) return p;
  }
  const candidates = [
    "/opt/toolchains/js/node_modules/@babel/preset-typescript",
    path.join(process.cwd(), "node_modules", "@babel/preset-typescript"),
    path.join(path.dirname(SELF), "node_modules", "@babel/preset-typescript"),
    path.join(path.dirname(path.dirname(SELF)), "node_modules", "@babel/preset-typescript"),
  ];
  for (const n of String(process.env.NODE_PATH || "").split(path.delimiter).filter(Boolean)) {
    candidates.push(path.join(n, "@babel/preset-typescript"));
  }
  for (const cand of candidates) {
    if (fs.existsSync(cand)) return cand;
  }
  return null;
}

// ---------------------------------------------------------------------------
// process execution
// ---------------------------------------------------------------------------
function winQuote(arg) {
  const s = String(arg);
  if (s === "") return '""';
  if (!/[\s"&|<>^()%!]/.test(s)) return s;
  return '"' + s.replace(/"/g, '\\"') + '"';
}

function runStep(cmdName, args, ctx) {
  const display = [cmdName, ...args].join(" ");
  const bin = resolveBinary(cmdName);
  if (!bin) {
    return { cmd: display, exit: 127, stdoutBuf: Buffer.alloc(0), stderr: "", spawnError: cmdName + " not found in PATH", timedOut: false };
  }
  let spawnCmd = bin;
  let spawnArgs = args;
  let verbatim = false;
  if (process.platform === "win32" && /\.(cmd|bat)$/i.test(bin)) {
    spawnCmd = process.env.ComSpec || "cmd.exe";
    spawnArgs = ["/d", "/s", "/c", [bin, ...args].map(winQuote).join(" ")];
    verbatim = true;
  }
  const res = spawnSync(spawnCmd, spawnArgs, {
    cwd: ctx.work,
    env: ctx.env,
    encoding: "buffer",
    timeout: STEP_TIMEOUT_MS,
    maxBuffer: MAX_BUFFER,
    windowsVerbatimArguments: verbatim,
  });
  const stdoutBuf = Buffer.isBuffer(res.stdout) ? res.stdout : Buffer.from(res.stdout || "");
  const stderrBuf = Buffer.isBuffer(res.stderr) ? res.stderr : Buffer.from(res.stderr || "");
  let stderr = stderrBuf.toString("utf8");
  let spawnError = null;
  if (res.error) {
    spawnError = res.error.code === "ETIMEDOUT" ? "timed out after " + STEP_TIMEOUT_MS + " ms" : String(res.error.message || res.error);
    stderr = (stderr ? stderr + "\n" : "") + spawnError;
  }
  return {
    cmd: display,
    exit: res.status === null ? 127 : res.status,
    stdoutBuf,
    stderr,
    spawnError,
    timedOut: Boolean(res.error && res.error.code === "ETIMEDOUT"),
  };
}

function errorSummary(text) {
  const lines = String(text || "")
    .trim()
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const hit = lines.find((l) => /(Error|error:|not supported|ERR_|ENOENT|EACCES|not found|timed out)/.test(l));
  return (hit || lines[lines.length - 1] || "pipeline failed").slice(0, 300);
}

// ---------------------------------------------------------------------------
// diffing
// ---------------------------------------------------------------------------
function splitLines(text) {
  return String(text).split("\n");
}

function lineDiff(aText, bText) {
  const a = splitLines(aText);
  const b = splitLines(bText);
  const n = a.length;
  const m = b.length;
  if (n * m > 2000000) {
    let p = 0;
    while (p < n && p < m && a[p] === b[p]) p++;
    let s = 0;
    while (s < n - p && s < m - p && a[n - 1 - s] === b[m - 1 - s]) s++;
    const out = [];
    for (let i = 0; i < p; i++) out.push("  " + a[i]);
    if (p + s < n || p + s < m) {
      out.push("  ...");
      for (let i = p; i < n - s; i++) out.push("- " + a[i]);
      for (let j = p; j < m - s; j++) out.push("+ " + b[j]);
      out.push("  ...");
    }
    for (let i = n - s; i < n; i++) out.push("  " + a[i]);
    return out;
  }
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

function compactDiff(aText, bText, maxLines) {
  if (maxLines === 0) return "";
  const lines = lineDiff(aText, bText);
  const changed = [];
  for (let i = 0; i < lines.length; i++) if (!lines[i].startsWith("  ")) changed.push(i);
  if (!changed.length) return "(identical)";
  const keep = new Set();
  for (const i of changed) {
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
  if (maxLines > 0 && out.length > maxLines) {
    const rest = out.length - maxLines;
    return out.slice(0, maxLines).join("\n") + "\n  ... (" + rest + " more diff lines; use --diff-lines 0 to see all)";
  }
  return out.join("\n");
}

function stripOneEol(buf) {
  let end = buf.length;
  if (end > 0 && buf[end - 1] === 0x0a) {
    end--;
    if (end > 0 && buf[end - 1] === 0x0d) end--;
  }
  return buf.subarray(0, end);
}

function firstByteDiff(a, b) {
  const n = Math.min(a.length, b.length);
  let i = 0;
  while (i < n && a[i] === b[i]) i++;
  let line = 1;
  let col = 1;
  const base = i <= a.length ? a : a;
  for (let k = 0; k < i && k < base.length; k++) {
    if (base[k] === 0x0a) {
      line++;
      col = 1;
    } else {
      col++;
    }
  }
  return { offset: i, line, column: col, sourceBytes: a.length, stdoutBytes: b.length };
}

// ---------------------------------------------------------------------------
// pipelines
// ---------------------------------------------------------------------------
function listFilesRec(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFilesRec(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function swcConfigFor(ext) {
  const isJs = [".js", ".mjs", ".cjs"].includes(ext);
  return (
    JSON.stringify(
      {
        jsc: {
          parser: isJs ? { syntax: "ecmascript", jsx: false } : { syntax: "typescript", tsx: false, decorators: false },
          target: "es2022",
        },
        module: { type: "es6" },
      },
      null,
      2,
    ) + "\n"
  );
}

function buildPipelines(inputName, ext) {
  const isJs = [".js", ".mjs", ".cjs"].includes(ext);
  const isCjs = ext === ".cts" || ext === ".cjs";
  const needBins = (names) => () => {
    for (const n of names) {
      if (!resolveBinary(n)) return { ok: false, reason: n + " not found in PATH" };
    }
    return { ok: true };
  };
  const babelPreset = findBabelPreset();
  const tscModule = isCjs ? "commonjs" : "esnext";
  const tscArgs = [inputName, "--target", "es2022", "--module", tscModule, "--outDir", "out/tsc-node", "--skipLibCheck"];
  if (isJs) tscArgs.push("--allowJs");

  return [
    {
      id: "bun-run",
      label: "bun run (native TS)",
      kind: "run",
      needs: needBins(["bun"]),
      make: () => ({ run: ["bun", ["run", inputName]] }),
    },
    {
      id: "bun-build-node",
      label: "bun build --target=node",
      kind: "compile",
      needs: needBins(["bun", "node"]),
      make: () => ({
        compile: ["bun", ["build", inputName, "--target=node", "--outfile", "out/bun-build-node.mjs"]],
        artifact: "out/bun-build-node.mjs",
      }),
    },
    {
      id: "bun-build-node-min",
      label: "bun build --target=node --minify",
      kind: "compile",
      needs: needBins(["bun", "node"]),
      make: () => ({
        compile: ["bun", ["build", inputName, "--target=node", "--minify", "--outfile", "out/bun-build-node-min.mjs"]],
        artifact: "out/bun-build-node-min.mjs",
      }),
    },
    {
      id: "deno-run",
      label: "deno run (native TS)",
      kind: "run",
      needs: needBins(["deno"]),
      make: () => ({ run: ["deno", ["run", inputName]] }),
    },
    {
      id: "node-native",
      label: "node (native TS, strip-only)",
      kind: "run",
      needs: needBins(["node"]),
      make: () => ({ run: ["node", [inputName]] }),
    },
    {
      id: "tsx-run",
      label: "tsx (esbuild loader)",
      kind: "run",
      needs: needBins(["tsx"]),
      make: () => ({ run: ["tsx", [inputName]] }),
    },
    {
      id: "tsc-node",
      label: "tsc --target es2022",
      kind: "compile",
      needs: needBins(["tsc", "node"]),
      make: () => ({
        compile: ["tsc", tscArgs],
        artifact: null,
        resolveArtifact: (work) => {
          const outDir = path.join(work, "out", "tsc-node");
          const jsFiles = fs.existsSync(outDir) ? listFilesRec(outDir).filter((f) => /\.(m|c)?js$/i.test(f)) : [];
          if (!jsFiles.length) return null;
          jsFiles.sort((x, y) => x.length - y.length || x.localeCompare(y));
          return path.relative(work, jsFiles[0]);
        },
      }),
    },
    {
      id: "esbuild-node",
      label: "esbuild --target=es2022",
      kind: "compile",
      needs: needBins(["esbuild", "node"]),
      make: () => ({
        compile: ["esbuild", [inputName, "--outfile=out/esbuild-node.mjs", "--format=esm", "--target=es2022"]],
        artifact: "out/esbuild-node.mjs",
      }),
    },
    {
      id: "esbuild-node-min",
      label: "esbuild --minify --target=es2022",
      kind: "compile",
      needs: needBins(["esbuild", "node"]),
      make: () => ({
        compile: ["esbuild", [inputName, "--outfile=out/esbuild-node-min.mjs", "--format=esm", "--target=es2022", "--minify"]],
        artifact: "out/esbuild-node-min.mjs",
      }),
    },
    {
      id: "swc-node",
      label: "swc (.swcrc, es2022)",
      kind: "compile",
      needs: needBins(["swc", "node"]),
      make: () => ({
        compile: ["swc", [inputName, "-o", "out/swc-node.mjs", "--config-file", ".swcrc"]],
        artifact: "out/swc-node.mjs",
      }),
    },
    {
      id: "babel-node",
      label: "babel preset-typescript",
      kind: "compile",
      needs: () => {
        const base = needBins(["babel", "node"])();
        if (!base.ok) return base;
        if (!babelPreset) return { ok: false, reason: "@babel/preset-typescript not found (set SELFPRINT_BABEL_PRESET)" };
        return { ok: true };
      },
      make: () => ({
        compile: ["babel", [inputName, "--out-file", "out/babel-node.mjs", "--no-babelrc", "--presets", babelPreset]],
        artifact: "out/babel-node.mjs",
      }),
    },
  ];
}

const ALL_PIPELINE_IDS = [
  "bun-run",
  "bun-build-node",
  "bun-build-node-min",
  "deno-run",
  "node-native",
  "tsx-run",
  "tsc-node",
  "esbuild-node",
  "esbuild-node-min",
  "swc-node",
  "babel-node",
];

function selectPipelineIds(ids, what) {
  for (const id of ids) {
    if (!ALL_PIPELINE_IDS.includes(id)) throw new UsageError("unknown pipeline id '" + id + "' in " + what + " (valid: " + ALL_PIPELINE_IDS.join(", ") + ")");
  }
  return ids;
}

// ---------------------------------------------------------------------------
// execution
// ---------------------------------------------------------------------------
function executePipelines(fileAbs, selectedIds, opts, saveDirAbs) {
  const srcBuf = fs.readFileSync(fileAbs);
  const inputName = path.basename(fileAbs);
  const ext = path.extname(inputName).toLowerCase();
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "selfprint-"));
  const outDir = path.join(work, "out");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(work, inputName), srcBuf);
  fs.writeFileSync(path.join(work, ".swcrc"), swcConfigFor(ext));

  const env = {
    ...process.env,
    NO_COLOR: "1",
    CI: "1",
    DENO_NO_UPDATE_CHECK: "1",
    BUN_INSTALL_CACHE_DIR: path.join(work, ".bun-cache"),
  };
  const ctx = { work, env };

  const defs = buildPipelines(inputName, ext).filter((d) => selectedIds.includes(d.id));
  const results = [];
  for (const d of defs) {
    const need = d.needs();
    if (!need.ok) {
      results.push({
        id: d.id,
        label: d.label,
        kind: d.kind,
        status: "missing",
        exit: null,
        reason: need.reason,
        stdout: "",
        stdoutBytes: 0,
        stdoutSha256: null,
        artifact: null,
        steps: [],
        _stdoutBuf: Buffer.alloc(0),
      });
      continue;
    }
    const made = d.make();
    const steps = [];
    let status = "ok";
    let exit = null;
    let artifactRel = made.artifact || null;
    let stdoutBuf = Buffer.alloc(0);
    let artifact = null;

    const pushStep = (r) => {
      const step = { cmd: r.cmd, exit: r.exit };
      if (r.stderr && r.stderr.trim()) step.stderr = r.stderr.trim().slice(0, 4000);
      steps.push(step);
      exit = r.exit;
      return step;
    };

    if (d.kind === "run") {
      const r = runStep(made.run[0], made.run[1], ctx);
      const step = pushStep(r);
      if (r.exit !== 0) {
        status = "error";
        step.errorSummary = errorSummary(r.stderr || r.spawnError || "exit code " + r.exit);
      } else {
        stdoutBuf = r.stdoutBuf;
      }
    } else {
      const c = runStep(made.compile[0], made.compile[1], ctx);
      const cstep = pushStep(c);
      if (c.exit !== 0) {
        status = "error";
        cstep.errorSummary = errorSummary(c.stderr || c.spawnError || "exit code " + c.exit);
      } else {
        if (!artifactRel && made.resolveArtifact) artifactRel = made.resolveArtifact(work);
        if (!artifactRel || !fs.existsSync(path.join(work, artifactRel))) {
          status = "error";
          cstep.errorSummary = "compiler exited 0 but produced no JavaScript file";
        } else {
          const r = runStep("node", [artifactRel], ctx);
          const rstep = pushStep(r);
          if (r.exit !== 0) {
            status = "error";
            rstep.errorSummary = errorSummary(r.stderr || r.spawnError || "exit code " + r.exit);
          } else {
            stdoutBuf = r.stdoutBuf;
          }
        }
      }
    }

    if (artifactRel) {
      const absArtifact = path.join(work, artifactRel);
      if (fs.existsSync(absArtifact)) {
        const artBuf = fs.readFileSync(absArtifact);
        artifact = { file: path.basename(artifactRel), bytes: artBuf.length, sha256: sha256(artBuf) };
        if (saveDirAbs) {
          const dest = path.join(saveDirAbs, d.id);
          fs.mkdirSync(dest, { recursive: true });
          fs.writeFileSync(path.join(dest, path.basename(artifactRel)), artBuf);
        }
      }
    }

    if (status === "ok") {
      const stdout = stdoutBuf.toString("utf8");
      results.push({
        id: d.id,
        label: d.label,
        kind: d.kind,
        status,
        exit,
        stdout,
        stdoutBytes: stdoutBuf.length,
        stdoutSha256: sha256(stdoutBuf),
        artifact,
        steps,
        _stdoutBuf: stdoutBuf,
      });
    } else {
      results.push({
        id: d.id,
        label: d.label,
        kind: d.kind,
        status,
        exit,
        stdout: "",
        stdoutBytes: 0,
        stdoutSha256: null,
        artifact,
        steps,
        _stdoutBuf: Buffer.alloc(0),
      });
    }
  }

  return { srcBuf, inputName, ext, work, results };
}

function publicPipeline(r) {
  const { _stdoutBuf, ...rest } = r;
  return rest;
}

function groupResults(results) {
  const ok = results.filter((r) => r.status === "ok");
  const groups = [];
  for (const r of ok) {
    const g = groups.find((x) => x.sha256 === r.stdoutSha256);
    if (g) g.ids.push(r.id);
    else groups.push({ sha256: r.stdoutSha256, bytes: r.stdoutBytes, ids: [r.id] });
  }
  return groups;
}

function tableLines(results) {
  const lines = [];
  for (const r of results) {
    const st = (r.status === "ok" ? "ok" : r.status).padEnd(7);
    let line = "  " + st + "  " + r.id.padEnd(22);
    if (r.status === "ok") {
      line += "stdout " + String(r.stdoutBytes).padStart(5) + "B " + shortSha(r.stdoutSha256);
      if (r.artifact) line += "  artifact " + String(r.artifact.bytes).padStart(5) + "B " + shortSha(r.artifact.sha256);
    } else if (r.status === "missing") {
      line += "(" + r.reason + ")";
    } else {
      const last = r.steps[r.steps.length - 1];
      line += "0B           " + (last && last.errorSummary ? last.errorSummary : "failed");
    }
    lines.push(line);
  }
  return lines;
}

function cleanup(work, keepTemp) {
  if (!keepTemp) {
    try {
      fs.rmSync(work, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}

// ---------------------------------------------------------------------------
// commands
// ---------------------------------------------------------------------------
function validateInputFile(file) {
  if (!file) throw new UsageError("missing <file>");
  const abs = path.resolve(file);
  let st;
  try {
    st = fs.statSync(abs);
  } catch {
    throw new UsageError("cannot read file: " + file);
  }
  if (!st.isFile()) throw new UsageError("not a file: " + file);
  const ext = path.extname(abs).toLowerCase();
  if (!VALID_EXT.has(ext)) {
    throw new UsageError("unsupported file extension '" + (ext || "(none)") + "' (supported: .ts .mts .cts .js .mjs .cjs; no JSX)");
  }
  return abs;
}

function cmdPortrait(file, opts) {
  const fileAbs = validateInputFile(file);
  const ids = opts.only ? selectPipelineIds(opts.only, "--only") : ALL_PIPELINE_IDS;
  if (opts.base) selectPipelineIds([opts.base], "--base");
  const saveDirAbs = opts.saveArtifacts ? path.resolve(opts.saveArtifacts) : null;
  if (saveDirAbs) fs.mkdirSync(saveDirAbs, { recursive: true });
  const srcBuf = fs.readFileSync(fileAbs);
  const run = executePipelines(fileAbs, ids, opts, saveDirAbs);
  try {
    const results = run.results;
    const groups = groupResults(results);
    const okList = results.filter((r) => r.status === "ok");
    const requestedBase = opts.base || null;
    let baseId = requestedBase;
    if (!baseId) baseId = okList[0] ? okList[0].id : null;
    const base = baseId ? results.find((r) => r.id === baseId) : null;
    const usableBase = base && base.status === "ok" ? base : null;

    const diffs = [];
    if (usableBase && opts.diffLines !== 0) {
      for (const r of okList) {
        if (r.id === usableBase.id) continue;
        if (r.stdoutSha256 === usableBase.stdoutSha256) continue;
        diffs.push({
          other: r.id,
          identical: false,
          diff: compactDiff(usableBase.stdout, r.stdout, opts.diffLines),
          _full: compactDiff(usableBase.stdout, r.stdout, 0),
        });
      }
    }

    const exitCode = okList.length > 0 ? 0 : 1;
    if (opts.json) {
      const report = {
        tool: "selfprint",
        version: VERSION,
        command: "portrait",
        generatedAt: new Date().toISOString(),
        file: { name: run.inputName, bytes: srcBuf.length, sha256: sha256(srcBuf) },
        options: { only: opts.only, base: baseId, diffLines: opts.diffLines, savedArtifacts: saveDirAbs || undefined },
        base: baseId,
        pipelines: results.map(publicPipeline),
        equivalenceGroups: groups,
        diffs: diffs.map((d) => ({ base: baseId, other: d.other, identical: false, diff: d._full })),
        tempDir: opts.keepTemp ? run.work : undefined,
      };
      process.stdout.write(JSON.stringify(report, null, 2) + "\n");
    } else {
      const log = [];
      log.push("== selfprint portrait ==");
      log.push("");
      log.push("file: " + run.inputName + " (" + srcBuf.length + " B, sha256 " + shortSha(sha256(srcBuf)) + ")");
      log.push("pipelines:");
      log.push(...tableLines(results));
      log.push("");
      log.push("stdout equivalence groups (" + groups.length + "):");
      if (!groups.length) log.push("  (none)");
      for (const g of groups) log.push("  " + shortSha(g.sha256) + "  " + g.ids.join(", "));
      if (usableBase) {
        log.push("");
        log.push("differences vs " + usableBase.id + " (base " + shortSha(usableBase.stdoutSha256) + "):");
        if (!diffs.length) log.push("  (none)");
        for (const d of diffs) {
          log.push("");
          log.push("--- " + d.other + " ---");
          log.push(d.diff);
        }
      } else if (baseId) {
        log.push("");
        log.push("differences: baseline " + baseId + " is not ok; no diffs shown");
      }
      if (saveDirAbs) log.push("", "artifacts saved: " + saveDirAbs);
      if (opts.keepTemp) log.push("workdir kept: " + run.work);
      process.stdout.write(log.join("\n") + "\n");
    }
    cleanup(run.work, opts.keepTemp);
    process.exit(exitCode);
  } catch (err) {
    cleanup(run.work, opts.keepTemp);
    throw err;
  }
}

function cmdCheck(file, opts) {
  const fileAbs = validateInputFile(file);
  if (!opts.expect) throw new UsageError("check requires --expect <ids|all>");
  if (opts.only) throw new UsageError("check uses --expect, not --only");
  let expectIds = opts.expect === "all" ? [...ALL_PIPELINE_IDS] : selectPipelineIds(splitList(opts.expect), "--expect");
  if (!expectIds.length) throw new UsageError("--expect must name at least one pipeline");
  expectIds = [...new Set(expectIds)];
  const saveDirAbs = opts.saveArtifacts ? path.resolve(opts.saveArtifacts) : null;
  if (saveDirAbs) fs.mkdirSync(saveDirAbs, { recursive: true });
  const srcBuf = fs.readFileSync(fileAbs);
  const run = executePipelines(fileAbs, expectIds, opts, saveDirAbs);
  try {
    const results = run.results;
    const groups = groupResults(results);
    const missing = results.filter((r) => r.status === "missing");
    const errored = results.filter((r) => r.status === "error");
    const pass = missing.length === 0 && errored.length === 0 && groups.length === 1;
    const okList = results.filter((r) => r.status === "ok");
    const baseline = okList[0] || null;
    const diffs = [];
    if (baseline && opts.diffLines !== 0) {
      for (const r of okList) {
        if (r.stdoutSha256 === baseline.stdoutSha256) continue;
        diffs.push({
          other: r.id,
          diff: compactDiff(baseline.stdout, r.stdout, opts.diffLines),
          _full: compactDiff(baseline.stdout, r.stdout, 0),
        });
      }
    }
    const failures = [];
    for (const r of missing) failures.push(r.id + ": missing (" + r.reason + ")");
    for (const r of errored) {
      const last = r.steps[r.steps.length - 1];
      failures.push(r.id + ": error (" + (last && last.errorSummary ? last.errorSummary : "failed") + ")");
    }
    if (missing.length === 0 && errored.length === 0 && groups.length > 1) {
      failures.push(groups.length + " distinct stdout outputs among " + results.length + " expected pipelines");
    }

    if (opts.json) {
      const report = {
        tool: "selfprint",
        version: VERSION,
        command: "check",
        generatedAt: new Date().toISOString(),
        file: { name: run.inputName, bytes: srcBuf.length, sha256: sha256(srcBuf) },
        check: { expect: expectIds, pass, baseline: baseline ? baseline.id : null, failures, groups },
        pipelines: results.map(publicPipeline),
        tempDir: opts.keepTemp ? run.work : undefined,
      };
      process.stdout.write(JSON.stringify(report, null, 2) + "\n");
    } else {
      const log = [];
      log.push("== selfprint check ==");
      log.push("");
      log.push("file: " + run.inputName + " (" + srcBuf.length + " B, sha256 " + shortSha(sha256(srcBuf)) + ")");
      log.push("expect: " + expectIds.join(", "));
      log.push("pipelines:");
      log.push(...tableLines(results));
      log.push("");
      log.push("stdout equivalence groups (" + groups.length + "):");
      if (!groups.length) log.push("  (none)");
      for (const g of groups) log.push("  " + shortSha(g.sha256) + "  " + g.ids.join(", "));
      if (diffs.length) {
        log.push("");
        log.push("differences vs " + baseline.id + ":");
        for (const d of diffs) {
          log.push("");
          log.push("--- " + d.other + " ---");
          log.push(d.diff);
        }
      }
      log.push("");
      if (pass) {
        log.push("PASS: " + results.length + " expected pipelines produced identical stdout (" + baseline.stdoutBytes + " B, sha256 " + baseline.stdoutSha256 + ")");
      } else {
        log.push("FAIL: " + failures.join("; "));
      }
      if (saveDirAbs) log.push("artifacts saved: " + saveDirAbs);
      if (opts.keepTemp) log.push("workdir kept: " + run.work);
      process.stdout.write(log.join("\n") + "\n");
    }
    cleanup(run.work, opts.keepTemp);
    process.exit(pass ? 0 : 1);
  } catch (err) {
    cleanup(run.work, opts.keepTemp);
    throw err;
  }
}

function cmdQuine(file, opts) {
  const fileAbs = validateInputFile(file);
  const ids = opts.only ? selectPipelineIds(opts.only, "--only") : ALL_PIPELINE_IDS;
  let requiredIds = null;
  if (opts.require) {
    if (opts.require === "all") {
      requiredIds = [...ids];
    } else {
      requiredIds = [...new Set(selectPipelineIds(splitList(opts.require), "--require"))];
      if (!requiredIds.length) throw new UsageError("--require must name at least one pipeline");
      const outside = requiredIds.filter((id) => !ids.includes(id));
      if (outside.length) throw new UsageError("--require ids not in the selected pipeline set: " + outside.join(", "));
    }
  }
  const saveDirAbs = opts.saveArtifacts ? path.resolve(opts.saveArtifacts) : null;
  if (saveDirAbs) fs.mkdirSync(saveDirAbs, { recursive: true });
  const srcBuf = fs.readFileSync(fileAbs);
  if (srcBuf.includes(0x0d)) process.stderr.write("selfprint: warning: file contains CR (CRLF); strict quine matching compares raw bytes\n");
  const run = executePipelines(fileAbs, ids, opts, saveDirAbs);
  try {
    const results = run.results;
    const details = [];
    const passMap = new Map();
    for (const r of results) {
      if (r.status !== "ok") {
        passMap.set(r.id, false);
        details.push({ id: r.id, status: r.status, pass: false, reason: r.reason || (r.steps[r.steps.length - 1] && r.steps[r.steps.length - 1].errorSummary) || "failed", firstDiff: null });
        continue;
      }
      const a = opts.ignoreTrailingNewline ? stripOneEol(srcBuf) : srcBuf;
      const b = opts.ignoreTrailingNewline ? stripOneEol(r._stdoutBuf) : r._stdoutBuf;
      const pass = a.equals(b);
      passMap.set(r.id, pass);
      const firstDiff = pass ? null : firstByteDiff(a, b);
      details.push({
        id: r.id,
        status: "ok",
        pass,
        sourceBytes: srcBuf.length,
        stdoutBytes: r.stdoutBytes,
        firstDiff,
        _diff: pass || opts.diffLines === 0 ? "" : compactDiff(a.toString("utf8"), b.toString("utf8"), opts.diffLines),
        _fullDiff: pass ? "" : compactDiff(a.toString("utf8"), b.toString("utf8"), 0),
      });
    }
    const anyPass = results.some((r) => passMap.get(r.id) === true);
    const allPass = results.length > 0 && results.every((r) => passMap.get(r.id) === true);
    const passed = requiredIds ? requiredIds.length > 0 && requiredIds.every((id) => passMap.get(id) === true) : anyPass;
    const runnable = details.filter((d) => d.status === "ok");
    const passCount = runnable.filter((d) => d.pass).length;

    if (opts.json) {
      const report = {
        tool: "selfprint",
        version: VERSION,
        command: "quine",
        generatedAt: new Date().toISOString(),
        file: { name: run.inputName, bytes: srcBuf.length, sha256: sha256(srcBuf) },
        quine: {
          ignoreTrailingNewline: opts.ignoreTrailingNewline,
          required: requiredIds,
          passed,
          anyPass,
          allPass,
          results: details.map(({ _diff, _fullDiff, ...rest }) => rest),
          diffs: runnable
            .filter((d) => d._fullDiff)
            .map((d) => ({ id: d.id, diff: d._fullDiff })),
        },
        pipelines: results.map(publicPipeline),
        tempDir: opts.keepTemp ? run.work : undefined,
      };
      process.stdout.write(JSON.stringify(report, null, 2) + "\n");
    } else {
      const log = [];
      log.push("== selfprint quine ==");
      log.push("");
      log.push("file: " + run.inputName + " (" + srcBuf.length + " B, sha256 " + shortSha(sha256(srcBuf)) + ")");
      log.push("mode: " + (opts.ignoreTrailingNewline ? "ignore one trailing LF/CRLF" : "strict byte equality") + " (stdout == source)");
      log.push("pipelines:");
      const byId = new Map(details.map((d) => [d.id, d]));
      for (const r of results) {
        const d = byId.get(r.id);
        if (r.status === "missing") {
          log.push("  " + "missing".padEnd(7) + "  " + r.id.padEnd(22) + "(" + r.reason + ")");
        } else if (r.status === "error") {
          const last = r.steps[r.steps.length - 1];
          log.push("  " + "error".padEnd(7) + "  " + r.id.padEnd(22) + (last && last.errorSummary ? last.errorSummary : "failed"));
        } else {
          const fd = d.firstDiff;
          const first = d.pass ? "" : "  first diff at byte " + fd.offset + " (source line " + fd.line + " col " + fd.column + "; source " + fd.sourceBytes + "B, stdout " + fd.stdoutBytes + "B)";
          log.push("  " + (d.pass ? "PASS" : "FAIL").padEnd(7) + "  " + r.id.padEnd(22) + "source " + String(srcBuf.length).padStart(5) + "B stdout " + String(r.stdoutBytes).padStart(5) + "B " + shortSha(r.stdoutSha256) + first);
        }
      }
      const shown = runnable.filter((d) => !d.pass && d._diff);
      if (shown.length) {
        log.push("");
        log.push("diffs (source -> stdout, base source):");
        for (const d of shown) {
          log.push("");
          log.push("--- " + d.id + " ---");
          log.push(d._diff);
        }
      }
      log.push("");
      log.push(
        "result: " +
          (passed ? "PASS" : "FAIL") +
          " -- " +
          passCount +
          "/" +
          runnable.length +
          " runnable pipelines reproduce the source exactly" +
          (requiredIds ? "; required: " + requiredIds.join(", ") : "; requirement: at least one pipeline"),
      );
      if (saveDirAbs) log.push("artifacts saved: " + saveDirAbs);
      if (opts.keepTemp) log.push("workdir kept: " + run.work);
      process.stdout.write(log.join("\n") + "\n");
    }
    cleanup(run.work, opts.keepTemp);
    process.exit(passed ? 0 : 1);
  } catch (err) {
    cleanup(run.work, opts.keepTemp);
    throw err;
  }
}

function cmdList(opts) {
  const defs = buildPipelines("app.ts", ".ts");
  const rows = defs.map((d) => {
    const need = d.needs();
    return { id: d.id, label: d.label, kind: d.kind, available: need.ok, reason: need.ok ? undefined : need.reason };
  });
  if (opts.json) {
    process.stdout.write(JSON.stringify({ tool: "selfprint", version: VERSION, command: "list", pipelines: rows }, null, 2) + "\n");
    return;
  }
  const log = ["== selfprint list ==", ""];
  for (const r of rows) {
    const line = "  " + (r.available ? "ok" : "missing").padEnd(8) + r.id.padEnd(22) + r.kind.padEnd(9) + r.label + (r.reason ? " (" + r.reason + ")" : "");
    log.push(line);
  }
  const missing = rows.filter((r) => !r.available).length;
  log.push("", rows.length - missing + "/" + rows.length + " pipelines available in this environment");
  process.stdout.write(log.join("\n") + "\n");
}

// ---------------------------------------------------------------------------
// container mode
// ---------------------------------------------------------------------------
function runInContainer(parsed) {
  const { command, file, opts } = parsed;
  if (!["portrait", "check", "quine", "list"].includes(command)) throw new UsageError("--image is only supported for portrait, check, quine, list");
  if (opts.runtime !== "auto") {
    // explicit runtime
  }
  const cwd = process.cwd();
  const other = [];
  if (command !== "list") {
    if (!file) throw new UsageError("missing <file>");
    const abs = path.resolve(file);
    const rel = path.relative(cwd, abs);
    if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) {
      throw new UsageError("with --image, <file> must be inside the current directory");
    }
    other.push("/in/" + rel.split(path.sep).join("/"));
  }
  if (opts.only) other.push("--only", opts.only.join(","));
  if (opts.expect) other.push("--expect", opts.expect);
  if (opts.require) other.push("--require", opts.require);
  if (opts.base) other.push("--base", opts.base);
  other.push("--diff-lines", String(opts.diffLines));
  if (opts.json) other.push("--json");
  if (opts.keepTemp) other.push("--keep-temp");
  if (opts.ignoreTrailingNewline) other.push("--ignore-trailing-newline");

  const mounts = ["-v", cwd + ":/in"];
  if (opts.saveArtifacts) {
    const saveAbs = path.resolve(opts.saveArtifacts);
    fs.mkdirSync(saveAbs, { recursive: true });
    mounts.push("-v", saveAbs + ":/out");
    other.push("--save-artifacts", "/out");
  }

  let runtimeBin = null;
  if (opts.runtime === "auto") {
    runtimeBin = resolveBinary("wslc") || resolveBinary("docker");
  } else {
    runtimeBin = resolveBinary(opts.runtime);
  }
  if (!runtimeBin) throw new UsageError("no container runtime found (need wslc or docker in PATH; or --runtime)");

  const runtimeArgs = ["run", "--rm", ...mounts, opts.image, "node", CONTAINER_CLI, command, ...other];
  const res = spawnSync(runtimeBin, runtimeArgs, { stdio: "inherit" });
  if (res.error) throw new UsageError("failed to run " + (opts.runtime === "auto" ? "container runtime" : opts.runtime) + ": " + (res.error.message || res.error));
  process.exit(res.status === null ? 1 : res.status);
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------
function main() {
  let parsed;
  try {
    parsed = parseArgs(process.argv.slice(2));
  } catch (err) {
    if (err instanceof UsageError) fail(err.message + "\n\n" + USAGE);
    throw err;
  }
  const { command, file, opts } = parsed;
  if (opts.help || command === "help") {
    process.stdout.write(USAGE + "\n");
    return;
  }
  if (opts.version || command === "version") {
    process.stdout.write("selfprint " + VERSION + "\n");
    return;
  }
  if (!command) {
    process.stdout.write(USAGE + "\n");
    process.exit(2);
  }
  if (opts.runtime !== "auto" && !opts.image) {
    fail("--runtime requires --image");
  }
  try {
    if (opts.image) {
      runInContainer(parsed);
      return;
    }
    switch (command) {
      case "portrait":
        cmdPortrait(file, opts);
        break;
      case "check":
        cmdCheck(file, opts);
        break;
      case "quine":
        cmdQuine(file, opts);
        break;
      case "list":
        cmdList(opts);
        break;
      default:
        throw new UsageError("unknown command '" + command + "' (valid: portrait, check, quine, list)");
    }
  } catch (err) {
    if (err instanceof UsageError) fail(err.message);
    throw err;
  }
}

main();
