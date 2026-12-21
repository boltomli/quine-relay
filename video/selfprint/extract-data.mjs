// extract-data.mjs -- reads real experiment outputs and writes data.js + out/selfprint.srt
// Run: node video/selfprint/extract-data.mjs
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { FPS, DURATION, CHAPTERS, CUES, SUBS } from "./timeline.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..", "..");
const exp = path.join(root, "experiments", "toolchain-variants");

function assert(cond, msg) {
  if (!cond) {
    console.error("ASSERT FAILED: " + msg);
    process.exit(1);
  }
}
function sha256(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}
function readText(p) {
  return fs.readFileSync(p, "utf8");
}

const report = JSON.parse(readText(path.join(exp, "results", "report.json")));
const reportCpp = JSON.parse(readText(path.join(exp, "results", "report-cpp.json")));
const toolchain = JSON.parse(readText(path.join(exp, "toolchain.json")));
const probeBuf = fs.readFileSync(path.join(exp, "probes", "selfprint.ts"));
const stripBuf = fs.readFileSync(path.join(exp, "probes", "selfprint-strip.ts"));
const quineBuf = fs.readFileSync(path.join(exp, "cli", "test", "fixtures", "quine.js"));
const quineSnap = JSON.parse(readText(path.join(here, "quine-snapshot.json")));

const probeRep = report.probes.find((p) => p.probe === "selfprint.ts");
const stripRep = report.probes.find((p) => p.probe === "selfprint-strip.ts");
assert(probeRep && stripRep, "both probe reports exist");
assert(sha256(probeBuf) === probeRep.probeSha256, "selfprint.ts sha matches report");
assert(sha256(stripBuf) === stripRep.probeSha256, "selfprint-strip.ts sha matches report");
assert(probeRep.equivalenceGroups.length === 9, "selfprint.ts has 9 equivalence groups");
assert(stripRep.equivalenceGroups.length === 7, "selfprint-strip.ts has 7 equivalence groups");
assert(sha256(quineBuf) === quineSnap.file.sha256, "quine fixture sha matches snapshot");
assert(quineSnap.file.bytes === quineBuf.length && quineBuf.length === 80, "quine fixture is 80 B");

const pb = new Map(probeRep.pipelines.map((p) => [p.id, p]));
const sb = new Map(stripRep.pipelines.map((p) => [p.id, p]));
const qp = new Map((quineSnap.pipelines || []).map((p) => [p.id, p]));

// ---- facts the storyboard depends on ----
assert(pb.get("bun-run").stdoutSha256 === pb.get("bun-build-node").stdoutSha256, "bun run == bun build");
assert(pb.get("bun-run").stdoutSha256.startsWith("d07e4c11bbe1"), "bun output hash d07e4c11bbe1");
assert(pb.get("bun-run").stdoutBytes === 468 && pb.get("bun-build-node").stdoutBytes === 468, "bun output 468 B");
assert(pb.get("deno-run").stdoutBytes === 465, "deno 465 B");
assert(pb.get("node-native").status === "error", "node-native errors on enum");
assert(/TypeScript enum is not supported/.test(pb.get("node-native").steps.at(-1).errorSummary || ""), "node enum error message");
assert(pb.get("tsc-node").stdoutBytes === 510, "tsc 510 B");
assert(pb.get("esbuild-node").stdoutBytes === 468, "esbuild 468 B");
assert(pb.get("swc-node").stdoutBytes === 503, "swc 503 B");
assert(pb.get("tsx-run").stdoutBytes === 410, "tsx 410 B");
assert(pb.get("babel-node").stdoutBytes === 457, "babel 457 B");
assert(pb.get("bun-build-node-min").stdoutBytes === 343, "bun min 343 B");
assert(pb.get("esbuild-node-min").stdoutBytes === 341, "esbuild min 341 B");
assert(sb.get("node-native").stdoutSha256.startsWith("b187e6b24ca0"), "node strip spaces hash b187e6b24ca0");
assert(sb.get("node-native").stdoutBytes === 298, "node strip 298 B");
assert(sb.get("bun-run").stdoutSha256 === sb.get("esbuild-node").stdoutSha256 && sb.get("bun-run").stdoutSha256 === sb.get("babel-node").stdoutSha256, "strip pretty group");
assert(sb.get("bun-build-node-min").stdoutSha256 === sb.get("esbuild-node-min").stdoutSha256, "strip min group");

const qPass = quineSnap.quine.results.filter((r) => r.pass).map((r) => r.id);
const qFail = quineSnap.quine.results.filter((r) => !r.pass).map((r) => r.id);
assert(qPass.length === 8 && qFail.length === 3, "quine 8 pass / 3 fail");
for (const id of ["bun-run", "bun-build-node", "deno-run", "node-native", "tsx-run", "tsc-node", "esbuild-node", "babel-node"]) {
  assert(qPass.includes(id), "quine passes " + id);
}
for (const id of ["bun-build-node-min", "esbuild-node-min", "swc-node"]) {
  assert(qFail.includes(id), "quine fails " + id);
}
assert(qp.get("bun-run").stdoutSha256 === quineSnap.file.sha256, "quine pass sha == source sha");
assert(qp.get("bun-build-node-min").stdoutSha256.startsWith("d4301b71d37b"), "bun min quine output d4301b71d37b");
assert(qp.get("esbuild-node-min").stdoutSha256.startsWith("d4301b71d37b"), "esbuild min quine output d4301b71d37b");
assert(qp.get("swc-node").stdoutSha256.startsWith("a31f120c9851"), "swc quine output a31f120c9851");
const quineFailOutputs = {
  "bun-build-node-min": "const f = ()=>`const f = ${o.toString()};console.log(f());`;console.log(f());\n",
  "esbuild-node-min": "const f = ()=>`const f = ${o.toString()};console.log(f());`;console.log(f());\n",
  "swc-node": "const f = ()=>`const f = ${f.toString()};console.log(f());`;console.log(f());\n",
};
for (const [id, out] of Object.entries(quineFailOutputs)) {
  assert(qp.get(id) && sha256(Buffer.from(out, "utf8")) === qp.get(id).stdoutSha256, "quine fail output matches sha for " + id);
}
assert(toolchain.tools.find((t) => t.tool === "bun").testedVersion === "1.5.0", "Bun 1.5.0");
assert(toolchain.cli && toolchain.cli.name === "selfprint" && toolchain.cli.version === "0.1.0", "CLI metadata present");

// ---- text helpers ----
function sectionsOf(stdout) {
  const lines = String(stdout || "").split("\n");
  const pre = [];
  const map = {};
  let cur = null;
  let buf = [];
  for (const line of lines) {
    const m = /^--- (.+) ---$/.exec(line);
    if (m) {
      if (cur) map[cur] = buf.join("\n").replace(/\n+$/, "");
      cur = m[1];
      buf = [];
    } else if (cur) buf.push(line);
    else pre.push(line);
  }
  if (cur) map[cur] = buf.join("\n").replace(/\n+$/, "");
  return { header: pre.join("\n").replace(/\n+$/, ""), sections: map };
}

function changedLines(aText, bText, limit) {
  const a = String(aText).split("\n");
  const b = String(bText).split("\n");
  const n = a.length;
  const m = b.length;
  if (n * m > 1500000) return [];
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
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ sign: "-", text: a[i] });
      i++;
    } else {
      out.push({ sign: "+", text: b[j] });
      j++;
    }
  }
  while (i < n) out.push({ sign: "-", text: a[i++] });
  while (j < m) out.push({ sign: "+", text: b[j++] });
  return out.slice(0, limit);
}

function trimPipeline(p, baseStdout) {
  const sec = sectionsOf(p.stdout);
  const last = p.steps && p.steps.length ? p.steps[p.steps.length - 1] : null;
  return {
    id: p.id,
    label: p.label,
    kind: p.kind,
    status: p.status,
    exit: p.exit,
    stdoutBytes: p.stdoutBytes,
    stdoutSha256: p.stdoutSha256,
    artifact: p.artifact || null,
    errorSummary: p.status === "ok" ? null : (last && last.errorSummary) || "failed",
    header: sec.header,
    sections: sec.sections,
    changedVsBun: p.status === "ok" && baseStdout && p.id !== "bun-run" ? changedLines(baseStdout, p.stdout, 28) : null
  };
}

const probePipelines = probeRep.pipelines.map((p) => trimPipeline(p, pb.get("bun-run").stdout));
const stripPipelines = stripRep.pipelines.map((p) => trimPipeline(p, sb.get("bun-run").stdout));

const quineResults = quineSnap.quine.results.map((r) => {
  const meta = qp.get(r.id) || {};
  return {
    id: r.id,
    status: r.status,
    pass: r.pass,
    sourceBytes: r.sourceBytes,
    stdoutBytes: r.stdoutBytes,
    stdoutSha256: meta.stdoutSha256 || null,
    firstDiff: r.firstDiff || null,
    reason: r.reason || null
  };
});

const data = {
  fps: FPS,
  duration: DURATION,
  chapters: CHAPTERS,
  cues: CUES,
  subs: SUBS,
  probe: {
    name: "selfprint.ts",
    bytes: probeBuf.length,
    sha256: sha256(probeBuf),
    source: probeBuf.toString("utf8"),
    pipelines: probePipelines
  },
  strip: {
    name: "selfprint-strip.ts",
    bytes: stripBuf.length,
    sha256: sha256(stripBuf),
    source: stripBuf.toString("utf8"),
    pipelines: stripPipelines
  },
  quine: {
    name: quineSnap.file.name,
    bytes: quineSnap.file.bytes,
    sha256: quineSnap.file.sha256,
    source: quineBuf.toString("utf8"),
    passed: quineSnap.quine.passed,
    anyPass: quineSnap.quine.anyPass,
    allPass: quineSnap.quine.allPass,
    results: quineResults,
    diffs: quineSnap.quine.diffs || [],
    failOutputs: quineFailOutputs
  },
  cli: {
    name: toolchain.cli.name,
    version: toolchain.cli.version,
    commands: toolchain.cli.commands,
    smokeTest: toolchain.cli.smokeTest,
    example: {
      checkPass: {
        cmd: "selfprint check selfprint.ts --expect bun-run,bun-build-node",
        out: "PASS: 2 expected pipelines produced identical stdout (468 B, sha256 d07e4c11bbe1f2c472ad7706a76cd520685c8c350b2c6427b5fe23a6025bc3ab)"
      },
      checkFail: {
        cmd: "selfprint check selfprint.ts --expect bun-run,deno-run",
        out: "FAIL: 2 distinct stdout outputs among 2 expected pipelines"
      },
      checkStrip: {
        cmd: "selfprint check selfprint-strip.ts --expect bun-run,esbuild-node,babel-node",
        out: "PASS: 3 expected pipelines produced identical stdout (222 B, sha256 8c3bb7f5b7dc9d41e18500ec8e8d5c624ca52454aff65eaa9e149f503f2bb631)"
      }
    }
  },
  tools: toolchain.tools.map((t) => ({ tool: t.tool, version: t.testedVersion, source: t.source })),
  cpp: reportCpp.pipelines.map((p) => ({
    id: p.id,
    label: p.label,
    stdoutBytes: p.stdoutBytes,
    stdoutSha256: p.stdoutSha256,
    stdout: p.stdout,
    binary: p.binary ? { bytes: p.binary.bytes, sha256: p.binary.sha256 } : null
  })),
  generatedFrom: {
    report: "experiments/toolchain-variants/results/report.json",
    quineSnapshot: "video/selfprint/quine-snapshot.json",
    reportGeneratedAt: report.generatedAt,
    quineGeneratedAt: quineSnap.generatedAt
  }
};

const dataText = "window.SP = " + JSON.stringify(data) + ";\n";
fs.writeFileSync(path.join(here, "data.js"), dataText);

function ts(sec) {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  const pad = (n, w) => String(n).padStart(w, "0");
  return pad(h, 2) + ":" + pad(m, 2) + ":" + pad(s, 2) + "," + pad(r, 3);
}
const srt = SUBS.map((s, i) => (i + 1) + "\n" + ts(s.a) + " --> " + ts(s.b) + "\n" + s.text.split("\n").join("\n") + "\n").join("\n");
fs.mkdirSync(path.join(here, "out"), { recursive: true });
fs.writeFileSync(path.join(here, "out", "selfprint.srt"), srt);

console.log("video/selfprint/data.js: " + Buffer.byteLength(dataText) + " B");
console.log("video/selfprint/out/selfprint.srt: " + SUBS.length + " cues, " + Buffer.byteLength(srt) + " B");
console.log("probe: " + probePipelines.filter((p) => p.status === "ok").length + "/11 ok, 9 groups; strip: " + stripPipelines.filter((p) => p.status === "ok").length + "/11 ok, 7 groups; quine: " + qPass.length + "/11 pass");
