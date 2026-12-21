# 视频 5：《九重自画像 · Self-Print》

> 状态：2026-12-21 完成 96 秒版（删去 no-eol 段落与重复面板），加程序化配乐并导出带 AAC 音轨的成片；源文件与规划已提交推送到 `origin/plan/videos-and-remix`。实验镜像、探针与 `selfprint` CLI 在 `experiments/toolchain-variants/`（commit `39f5d9c`）。视频产物在 `video/selfprint/`（`index.html`、`script.md`、`timeline.mjs`、`extract-data.mjs`、`quine-snapshot.json`、`render.mjs`、`music.mjs`）。
>
> 制作进度：96 秒 / 6 章 / 29 条字幕 / 2,880 帧的 HTML + Canvas 分镜已完成，并通过抽帧目视检查；带配乐成片 `out/selfprint-16x9.mp4`（96.000 s / 2,880 帧 / 23,699,481 B / SHA-256 `dfdb7293fb42…`，AAC 192 kbps 48 kHz 立体声，-24.5 LUFS / LRA 2.3 LU / 真峰值 -7.5 dBFS）已导出并通过 ffprobe 与 ebur128 核验。**未发布，无旁白；成片、WAV、SRT、data.js 与抽帧 PNG 不入库。**

## 1. 定位

- **主题**：同一份 TypeScript 文件 `selfprint.ts`（1,357 B），交给 11 条工具链，不写一行探测代码；每条工具链只把 `Function.prototype.toString()` 看到的自己和正常运行时输出打印出来。10 条成功、1 条报错，输出分成 9 组——源码没变，自画像却各不相同。
- **递进**：
  1. 先看差异（C0 冷开场：源码 + 九宫格）；
  2. 讲清楚为什么不是作弊（C1：三条规则、同名同源、0 探测）；
  3. 逐条管线点名（C2：Bun、Deno、Node、tsc、esbuild、swc、tsx、Babel、两条 minify，全部真实输出/字节/哈希）；
  4. 互动式读指纹（C3：tsx 的 `static{__name(...)}`、tsc 的 4 空格与括号、Node 的等量空格）；
  5. 划清边界：自画像不是 quine（C4：`quine.js` 80 B 单行，8/11 PASS，3 条 FAIL 及失败原因）；
  6. 落到工具（C5：`selfprint` CLI 0.1.0 的 portrait/check/quine/list、退出码、实测输出与边界声明）。
- **不夸大**：`selfprint.ts` / `selfprint-strip.ts` 是自画像探针，不是 quine；真 quine 判定只使用 `cli/test/fixtures/quine.js`。
- **已出片、未发布**：成片（`out/selfprint-16x9.mp4`，带程序化配乐）已导出并通过核验；未上传平台、未加入 `site/series.js`，MP4 与配乐 WAV 均在 gitignore 范围。

## 2. 实验基础（事实，全部有断言）

### 2.1 三条规则

- 同一份源码：所有管线读同一个 `selfprint.ts`（1,357 B，sha256 `6733f42a2bd1…`）。
- 不探测工具链：探针里没有 `process.version`、`Bun.version`、`Deno.version`、`process.env`、`#ifdef`、`__has_*` 或按工具链选分支。
- 只让工具链自己的表示说话：`Function.prototype.toString()` 的文本 + `console.log` 的运行时输出；C++ 探针同理。

### 2.2 11 条管线 × selfprint.ts

| 管线 | 输出 | sha256 前缀 | 说明 |
| --- | --- | --- | --- |
| `bun-run` | 468 B | `d07e4c11bbe1` | 与下一行逐字节相同 |
| `bun-build-node` | 468 B | `d07e4c11bbe1` | 唯一相同的一组 |
| `bun-build-node-min` | 343 B | `ac742d6b7e13` | 改名：`class t`、`function r/b`、`(n)=>n+1` |
| `deno-run` | 465 B | `1889e6d935fe` | 与 Bun 差 2 处：`){` 与 `(x)=>` |
| `node-native` | ERROR | — | strip-only 不支持 `enum`：`ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` |
| `tsx-run` | 410 B | `ab5f8a557c84` | 压成一行，注入 `static{__name(this,"Counter")}` |
| `tsc-node` | 510 B | `cbe45cf2a283` | 4 空格、保留 `(this.#n += by)` 括号；真的做类型检查 |
| `esbuild-node` | 468 B | `e808c2b29d22` | 同为 468 B，但字段 `label; #n;` 后置 |
| `esbuild-node-min` | 341 B | `6e168a88e747` | 改名：`class u`、`function o/l`、`n=>n+1` |
| `swc-node` | 503 B | `ff8866855de2` | 4 空格、`){`、`(x)=>` |
| `babel-node` | 457 B | `0e9f7f3d442d` | 类里只剩 `#n;`；箭头 `x => x + 1` |

- 结果：10 成功 / 1 报错 / **9 组等价输出**；依据是每条管线 stdout 的 sha256。
- 可擦除版 `selfprint-strip.ts`（906 B，sha `688edbe4217b…`）：**11/11 成功、7 组**；`node-native` 输出 298 B（`b187e6b24ca0`），类型位被等量空格替换、列位保留。
- `report.json` 生成时间：`2026-12-21T04:23:56.317Z`；数据由 `extract-data.mjs` 逐项断言（探针 sha、各组字节/哈希、quine 8 PASS/3 FAIL、CLI 0.1.0 等）。

### 2.3 真 quine 判定（quine.js）

- 夹具：`cli/test/fixtures/quine.js`，80 B，单行，sha256 `40a257d28957…`；机制为 `const f = () =>` + 模板字符串 + `f.toString()`，不读文件、无分支。
- `selfprint quine quine.js --image toolchain-variants:local`：**8 PASS / 3 FAIL**。
  - PASS（8）：bun-run、bun-build-node、deno-run、node-native、tsx-run、tsc-node、esbuild-node、babel-node（80 B，sha 与源文件相同）。
  - FAIL（3，均 78 B，firstDiff offset 12）：`bun-build-node-min` 与 `esbuild-node-min` 输出 `${o.toString()}`（sha `d4301b71d37b`）；`swc-node` 只把 `() =>` 压成 `()=>`（sha `a31f120c9851`）。

### 2.4 selfprint CLI 0.1.0

- 命令：`portrait <file>`、`check <file> --expect <ids>`、`quine <file>`、`list`；退出码 0 / 1 / 2。
- 零依赖（Node >= 18），镜像内 `/opt/toolchains/bin/selfprint`；宿主 `--image toolchain-variants:local` 自动选 wslc/docker 并把 cwd 挂成 `/in`。
- 片中终端实测：
  - `selfprint check selfprint.ts --expect bun-run,bun-build-node` → PASS（468 B，sha `d07e4c11bbe1…`，exit 0）；
  - `selfprint check selfprint-strip.ts --expect bun-run,esbuild-node,babel-node` → PASS（222 B，sha `8c3bb7f5b7dc…`，exit 0）；
  - `selfprint check selfprint.ts --expect bun-run,deno-run` → FAIL（2 distinct stdout outputs，exit 1）。
- 冒烟：host 14/14（2/11 pipelines available）；container bind mount 21/21（11/11 pipelines available）。
- C++ 彩蛋：`report-cpp.json` 中 g++ 121 B、clang++ 57 B、zig c++ 57 B，仅写入 `data.cpp`，不进视频主线。

## 3. 结构、分镜与时间码（96 秒，30 fps，6 章）

| 章 | 时间 | 标题 | 内容 |
| --- | --- | --- | --- |
| C0 | 0:00–0:12 | 冷开场 | 标题（0.22–3.25）→ 真实 `selfprint.ts` 文件卡滚动 + 6 个语法特征（3.1–8.2）→ 3×3 九组输出卡（8.2–11.75） |
| C1 | 0:12–0:25 | 规则 | 三规则卡（12.3–15.62）→ 源码节选 + 真实运行时输出 + 5 段 toString（15.62–19.42）→ 五段转译流程 + 四张差异卡（19.42–24.65） |
| C2 | 0:25–0:53 | 九种自画像 | 总览（25.15）→ Bun 26.2、Deno 29.2、Node 32.0、tsc 35.1、esbuild 38.0、swc 40.8、tsx 43.6、Babel 46.5、minify 49.3–52.4；左侧 11 管线轨道高亮当前项 |
| C3 | 0:53–1:04 | 读指纹 | 指纹 01 遮罩→揭晓 tsx（53.3–58.9，56.1 揭晓）→ 指纹 02 tsc（58.9–61.6）→ 指纹 03 Node strip-only（61.6–63.95） |
| C4 | 1:04–1:18 | 真 quine 判定 | 自画像 ≠ quine（64.3–67.32）→ `quine.js` 80 B 源码卡（67.32–70.65）→ 矩阵 8 PASS/3 FAIL（70.6–74.6）+ 失败明细（74.6–77.5） |
| C5 | 1:18–1:36 | CLI 与收尾 | CLI 字标 + mini 终端（78.32–81.02）→ 四命令卡（81.0–83.7）→ 终端三条 check（83.7–88.52）→ 四张边界卡（88.52–91.42）→ 收尾句（91.42–93.7）→ 署名卡（93.7–96.0） |

字幕 29 条，时间码与每条对应画面见 `video/selfprint/script.md` 第 4 节；唯一时间源在 `timeline.mjs` 的 `SUBS`。

## 4. 证据与数据来源

- `video/selfprint/extract-data.mjs` 读取并断言：`results/report.json`（两个探针的 sha、11 条管线的状态/字节/sha、等价组数 9 与 7、Node enum 报错文本）、`toolchain.json`（版本与 CLI 元数据）、`probes/*.ts` 与 `cli/test/fixtures/quine.js` 的字节与 sha、`quine-snapshot.json`（CLI 实跑 8 PASS / 3 FAIL）、3 条失败输出字符串的 sha 与快照一致。
- 断言失败即构建失败；数据写入 `data.js`（`window.SP`）与 `out/selfprint.srt`，均被 gitignore（`video/*/data.js`、`video/*/out/`）。
- `quine-snapshot.json` 由 `selfprint quine ... --json --image toolchain-variants:local` 实跑整理。
- 抽帧：`node video/selfprint/render.mjs --stills ...` 通过 headless Edge CDP 导出 PNG 到 `out/check/`，已目视检查标题、源码滚动、九宫格、规则卡、转译流程、逐管线、读指纹、quine 矩阵、CLI、命令卡、边界、收尾与署名帧。
- **实跑环境**：Windows 宿主 + `wslc 3.1.0.0` + 本地镜像 `toolchain-variants:local`（linux/amd64，Ubuntu 26.04，工具链版本见 `toolchain.json`）；所有数字来自 2026-12-21 的快照。
- **配乐与成片**：`video/selfprint/music.mjs` 从 `timeline.mjs` 读取 `DURATION`、`CHAPTERS` 与 `SUBS`，确定性合成 48 kHz 立体声 16-bit WAV（`out/selfprint-bgm.wav`，96.000 s，18,432,044 B，无采样、无 npm），并把 pad / 贝斯 / 钟声 / tick / 扫频 / riser / boom 对齐到 29 段 pad 与 C0–C5 全部画面 cue（生成后打印 5 ms RMS 同步报告与分段 RMS）；`render.mjs --music` 以 libx264 CRF 15 / preset slow 视频 + AAC 192k 音频封装 MP4（`-shortest`、`+faststart`）；成片经 ffprobe（h264 1920×1080 30 fps 2,880 帧 yuv420p + aac 48 kHz 立体声 192 kbps，duration 96.000000 s，23,699,481 B，SHA-256 `dfdb7293fb42…`）与 ffmpeg ebur128（I -24.5 LUFS、LRA 2.3 LU、真峰值 -7.5 dBFS）核验，渲染日志无 `PAGE ERRORS`。

## 5. 明确不做什么

- 不做在线沙箱服务（用户已确认不是重点）。
- 不把 `selfprint.ts` / `selfprint-strip.ts` 称为 quine；不把自画像输出与“重建源码”混为一谈。
- 不声称覆盖所有 JS/TS 工具链：只讲镜像内的 11 条管线与 8 类工具。
- 不改仓库既有生成物（`src/`、`Makefile`、`QR.rb`、根 `README.md`、`langs.png`）；实验与视频代码独立在 `experiments/toolchain-variants/` 与 `video/selfprint/`。
- 不在探针/夹具里加入任何工具链名字、版本探测或按工具链分支。
- 不演示 no-eol / lenient 这类字节陷阱（已从视频、数据与文档中移除）；不做旁白；不擅自把视频 05 写入 `site/series.js` 或发布会话（配乐与成片导出已按用户要求完成）。
- 不把 C++ 探针彩蛋放进主线；不把 11 条管线外的运行时/转发器数据混进事实表。

## 6. 验收标准

- `node video/selfprint/extract-data.mjs` 通过，输出：`video/selfprint/data.js`（`window.SP`）、`out/selfprint.srt`（29 cues）、`probe: 10/11 ok, 9 groups; strip: 11/11 ok, 7 groups; quine: 8/11 pass`。
- `node video/selfprint/render.mjs --stills ...` 抽帧正常（`page ready: frames=2880 fps=30 dur=96.0s`，无 `PAGE ERRORS`），关键帧无文字重叠、截断、溢出；章节边界与字幕不冲突。
- `script.md`、本规划、`plans/README.md` 的标题《九重自画像 · Self-Print》、时长 96 s、6 章、29 条字幕、2,880 帧与数据事实一致。
- 不写代码的人看完能复述：同一份 TS 经 11 条管线得到 10 成功 / 1 报错 / 9 组；差异只来自转译与打印，不是探测；`selfprint.ts` 不是 quine；`quine.js` 8 PASS / 3 FAIL；CLI 的 portrait/check/quine/list 与退出码。
- 技术正确性：片中所有字节数、sha256 前缀、管线 id、差异点与 CLI 输出能在 `report.json` / `quine-snapshot.json` / `toolchain.json` / 实测输出中找到；诚实边界在片尾、脚本与规划中均明确。
- 配乐与成片（2026-12-21 追加）：`node video/selfprint/music.mjs` 生成 `out/selfprint-bgm.wav`（48 kHz 立体声 PCM，96.000 s）；`node video/selfprint/render.mjs --music video/selfprint/out/selfprint-bgm.wav` 导出 2,880 帧 + AAC 音轨；ffprobe 显示 h264 1920×1080 / 30 fps / 2,880 帧 + aac 48 kHz 立体声 192 kbps、duration 96.000000 s；ebur128 整体响度 -24.5 LUFS、真峰值 -7.5 dBFS；日志无 `PAGE ERRORS`。

## 7. 风险与后续

- 工具链版本漂移：所有文本/字节/哈希依赖 2026-12-21 快照；升级任一工具链后需重跑实验、更新 `report.json` / `quine-snapshot.json` 并重跑 `extract-data.mjs`（断言会先暴露变化）。
- 版本迁移路径：重跑 `extract-data.mjs` 后抽帧复核受影响场景（C2 逐管线、C3 指纹、C4 矩阵）。
- 后续可选：补旁白；把视频 05 加入 `site/series.js` 与站点构建并发布到平台；扩充管线或提供可复现实验脚本的 CI 作业。以上均待明确要求后再做。
