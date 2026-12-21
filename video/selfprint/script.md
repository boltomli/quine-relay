# 《九重自画像 · Self-Print》96 秒 — 脚本与交付说明

对应规划：`plans/video-05-selfprint.md`。本目录是视频 05 的实现产物；实验代码在 `experiments/toolchain-variants/`（已提交并推送到 `origin/plan/videos-and-remix`，commit `39f5d9c`）。仓库既有生成物（`src/`、`Makefile`、`QR.rb`、根 `README.md`、`langs.png`）未改动。视频 05 源文件与规划已提交并推送到 `origin/plan/videos-and-remix`；**已加程序化配乐并导出带 AAC 音轨的 96 秒成片（未发布）**，成片、配乐 WAV、SRT、data.js 与抽帧 PNG 均在 gitignore 范围，不入库。

## 1. 规格

| 项 | 值 |
| --- | --- |
| 场景 | `index.html`（单文件 HTML + Canvas 2D 确定性 `render(t)`），浏览器打开即可播放；`?export=1` 隐藏 UI 供逐帧导出 |
| 时长 / 帧率 | 96.000 s（2,880 帧，最大可 seek 帧 2,879）· 1920×1080 · 30 fps |
| 数据 | `extract-data.mjs` → `data.js`（`window.SP`，35,364 B，gitignore）；`out/selfprint.srt`（29 条字幕，3,054 B，gitignore） |
| 数据来源 | `experiments/toolchain-variants/results/report.json`（2026-12-21T04:23:56.317Z）、`report-cpp.json`、`toolchain.json`、`probes/selfprint.ts`、`probes/selfprint-strip.ts`、`cli/test/fixtures/quine.js`、`cli/selfprint.mjs` 与 `video/selfprint/quine-snapshot.json`（CLI 实跑快照 2026-12-21T09:41:54.878Z） |
| 配乐 | `music.mjs` 程序化合成（无采样、无 npm、确定性；48 kHz 立体声 16-bit PCM，A minor / C major，0.75 s 脉冲，Schroeder 混响），输出 `out/selfprint-bgm.wav`（96.000 s，18,432,044 B，gitignore）；按 `timeline.mjs` 的章节与画面 cue 对齐 pad / 贝斯 / 钟声 / tick / 扫频 / riser / boom，生成后打印 5 ms RMS 同步报告 |
| 导出 | `node render.mjs --music out/selfprint-bgm.wav`（headless Edge CDP + ffmpeg libx264 CRF 15 / preset slow + AAC 192k）→ `out/selfprint-16x9.mp4`：96.000 s / 2,880 帧 / 23,699,481 B / SHA-256 `dfdb7293fb42…`；音轨 AAC 48 kHz 立体声 192 kbps，整体响度 -24.5 LUFS、LRA 2.3 LU、真峰值 -7.5 dBFS；不带 `--music` 则静音（`-an`）；`--stills ...` 输出 PNG 到 `out/check/` 做目视验证 |
| 字体 | Cascadia Mono / Consolas（mono）+ Microsoft YaHei（中文），系统字体，无外部依赖 |
| 时间源 | 章节与时间码在 `timeline.mjs`（`FPS`、`DURATION`、`CHAPTERS`、`CUES`、`SUBS`）；`extract-data.mjs` 将其写入 `data.js` 与 `out/selfprint.srt` |

## 2. 真实数据事实表（关键数字均由 `extract-data.mjs` 断言）

### 2.1 探针与规则

| 事实 | 值 | 来源 |
| --- | --- | --- |
| 探针 `selfprint.ts` | 1,357 B · sha256 `6733f42a2bd11a32fd01218b544db3e1916a185c7bf28ae2f9958e56dc2f8d49` | `probes/selfprint.ts` |
| 可擦除版探针 `selfprint-strip.ts` | 906 B · sha256 `688edbe4217b29a4c70dfd618f09378ce94e93cdfe043b485a9a49eb3349617d` | `probes/selfprint-strip.ts` |
| 反作弊约束 | 探针不含工具链名字/版本探测、`#ifdef`、`__has_*` 或按工具链选分支；只调用 `Function.prototype.toString()` 与正常运行时输出 | `probes/selfprint.ts` 头部注释与源码 |
| 输出结构 | 3 行运行时输出（`mode=` / `wrap=` / `run=`，所有成功管线完全一致）+ 5 段 `toString()`（Counter、Counter.bump、Wrap.double、unbox、arrow） | `report.json` |

### 2.2 11 条管线 × selfprint.ts（10 成功 / 1 报错 / 9 组）

| 管线 | 输出 | sha256 前缀 | 关键特征 |
| --- | --- | --- | --- |
| `bun-run` | 468 B | `d07e4c11bbe1` | 与 `bun-build-node` 逐字节相同；字段留在 class 顶部 |
| `bun-build-node` | 468 B | `d07e4c11bbe1` | 同组（唯一相同的一组） |
| `bun-build-node-min` | 343 B | `ac742d6b7e13` | 改名：`class t`、`function r/b`、`arrow (n)=>n+1` |
| `deno-run` | 465 B | `1889e6d935fe` | 与 Bun 只差 2 处：`constructor(... ){` 少空格、`(x)=>x + 1` |
| `node-native` | 0 B（ERROR） | — | `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript enum is not supported in strip-only mode` |
| `tsx-run` | 410 B | `ab5f8a557c84` | 压成一行，注入 `static{__name(this,"Counter")}` |
| `tsc-node` | 510 B | `cbe45cf2a283` | 4 空格缩进；保留 `(this.#n += by)` 括号；唯一真的做类型检查 |
| `esbuild-node` | 468 B | `e808c2b29d22` | 与 Bun 同为 468 B，但类字段 `label; #n;` 搬到 constructor 之后 |
| `esbuild-node-min` | 341 B | `6e168a88e747` | 改名：`class u`、`function o/l`、`arrow n=>n+1` |
| `swc-node` | 503 B | `ff8866855de2` | 4 空格缩进；`constructor(... ){`；`(x)=>x + 1` |
| `babel-node` | 457 B | `0e9f7f3d442d` | 类里只剩 `#n;`（不声明参数属性生成的 `label;`）；箭头 `x => x + 1` |

- 9 组等价输出：{bun-run, bun-build-node}、bun-min、deno、tsx、tsc、esbuild、esbuild-min、swc、Babel。
- `selfprint-strip.ts`（只含可擦除语法）：**11/11 成功、7 组**；`node-native` 不再报错，输出 298 B（`b187e6b24ca0`），类型位被等量空格替换，列位保留（如 `function distance2D(p       , scale         = 1)         {`）；`bun-run / bun-build-node / esbuild-node / babel-node` 同为 222 B（`8c3bb7f5b7dc`）；两个 minify 同为 167 B（`d8382da007bf`）。

### 2.3 真 quine 判定（只针对 `quine.js` 夹具）

| 项 | 值 |
| --- | --- |
| 夹具 | `cli/test/fixtures/quine.js`：80 B · 单行 · sha256 `40a257d2895786f5b93806cf17872c53f9ad86be99f723120517ad403dff6703` |
| 自重建机制 | ``const f = () => `const f = ${f.toString()};console.log(f());`;console.log(f());``（源文件末尾带一个 LF） |
| 实测（`selfprint quine quine.js --image toolchain-variants:local`） | **8 PASS / 3 FAIL**；PASS = bun-run、bun-build-node、deno-run、node-native、tsx-run、tsc-node、esbuild-node、babel-node（均 80 B，sha 与源文件相同） |
| 3 条 FAIL（均 78 B，firstDiff offset 12 / 第 13 列） | `bun-build-node-min` 与 `esbuild-node-min`：`d4301b71d37b`（`()=>`、`f` 改名 `o` → 输出里 `${o.toString()}`）；`swc-node`：`a31f120c9851`（只把 `() =>` 压成 `()=>`，保留 `${f.toString()}`） |

### 2.4 工具链版本与 CLI

| 工具 | 版本（`toolchain.json`） |
| --- | --- |
| Bun | 1.5.0 |
| Node | v26.15.1（npm 11.21.3） |
| Deno | 2.9.9（V8 15.8.62.23-rusty, TypeScript 6.0.3） |
| tsc | 7.1.2 |
| esbuild | 0.28.2 |
| swc | @swc/cli 0.8.2、@swc/core 1.16.32 |
| tsx | 4.23.16 |
| Babel | 8.1.8（@babel/core 8.1.9） |
| 其他 | zig 0.17.1、gcc/g++ 15.2.0、clang/clang++ 21.1.8、tcc 0.9.27（C++ 探针与基础镜像） |

- CLI：`selfprint 0.1.0`，零依赖（Node >= 18），命令 `portrait / check / quine / list`；退出码 0 成功、1 不一致/失败、2 用法或输入错误；`--image toolchain-variants:local` 让宿主用容器内完整 11 条管线。
- `check` 示例（片中终端）：`selfprint check selfprint.ts --expect bun-run,bun-build-node` → PASS（468 B，sha `d07e4c11bbe1…`，exit 0）；`… --expect bun-run,deno-run` → FAIL（2 distinct stdout outputs，exit 1）；`selfprint check selfprint-strip.ts --expect bun-run,esbuild-node,babel-node` → PASS（222 B，sha `8c3bb7f5b7dc…`，exit 0）。
- 冒烟测试：宿主 14/14 通过（宿主只有 2/11 管线可用）；容器 bind mount 21/21 通过（11/11 管线可用）。
- C++ 探针彩蛋（仅存于 `data.cpp`，不进主线）：`g++` 输出 121 B，`clang++` 与 `zig c++` 各 57 B。

## 3. 章节与分镜（6 章，右上章节标签 + 6 段进度条）

| 章 | 时间 | 标题 | 画面与台词要点 |
| --- | --- | --- | --- |
| C0 | 0:00–0:12 | 冷开场 | 0.22–3.25 s 标题《九重自画像 / SELF-PRINT》与 3×3 淡网格；3.1–8.2 s 真实 `selfprint.ts` 文件卡（1,357 B · sha256 `6733f42a2bd1`）自动滚动，右侧 6 个语法特征逐条出现；8.2–11.75 s 3×3 九组输出卡（01 Bun run + Bun build `identical` … 09 Babel）与「10 条成功 → 9 组」标题 |
| C1 | 0:12–0:25 | 规则 | 12.3–15.62 s 三张规则卡（同一份源码 / 不探测工具链 / 只让工具链自己说话）与底部横幅；15.62–19.42 s 源码 lines 11–38 节选（高亮 enum、namespace、public readonly、括号、satisfies、箭头）与右侧真实运行时输出 + 5 段 toString 列表；19.42–24.65 s 五段转译流程卡与四张差异示例卡（箭头、括号、类字段、列位） |
| C2 | 0:25–0:53 | 九种自画像 | 25.15 s 管线总览；随后逐条点名：Bun（26.2，两管线 identical、468 B）、Deno（29.2，两处差异）、Node（32.0，真实报错 + `selfprint-strip.ts` 空格可视化 298 B）、tsc（35.1，4 空格 + 括号）、esbuild（38.0，字段搬到 constructor 后）、swc（40.8，`){` 与 `(x)=>`）、tsx（43.6，单行 + `static{__name(...)}`）、Babel（46.5，只剩 `#n`）、两条 minify（49.3，`class t` / `class u`） |
| C3 | 0:53–1:04 | 读指纹 | 53.3–58.9 s 指纹 01：遮住 `__name` 的 tsx 输出 → 56.1 s 揭晓 tsx（候选表 6 项高亮 + 证据条）；58.9–61.6 s 指纹 02：4 空格 + 括号 → tsc；61.6–63.95 s 指纹 03：node-native 空格式输出（空格显示为 ·）→ Node strip-only |
| C4 | 1:04–1:18 | 真 quine 判定 | 64.3–67.32 s 自画像 ≠ quine 双卡对比 + 「是探针，不是 quine」横幅；67.32–70.65 s `quine.js` 80 B 单行源码卡（高亮 `f.toString()` 与模板串）+ 3 条机制 / 固定点检查；70.6–77.5 s `selfprint quine` 命令条 + 11 卡矩阵（8 PASS / 3 FAIL，71.9 起）+ 3 条 FAIL 的源码/输出对照（74.6 起） |
| C5 | 1:18–1:36 | CLI 与收尾 | 78.32–81.02 s `selfprint` 字标、v0.1.0、四个命令胶囊与 mini 终端（`--version` / `list` 实测）；81.0–83.7 s 四张命令卡（portrait / check / quine / list）；83.7–88.52 s 终端里三条真实 `check` 输出（PASS / PASS / FAIL 与 exit 0/0/1）；88.52–91.42 s 四张边界卡（自画像≠quine、只覆盖 11 条、版本固定 2026-12-21、探针不探测工具链）；91.42–93.7 s 收尾「源码没变，变的是工具链留下的表示」；93.7–96.0 s 片尾署名与声明 |

## 4. 逐句字幕（29 条，唯一时间源在 `timeline.mjs` 的 `SUBS`）

| # | 时间 (s) | 中文主字幕（两行以 / 分隔） | 对应画面 |
| --- | --- | --- | --- |
| 1 | 0.2–2.95 | 同一份 TypeScript，交给 11 条工具链， / 0 行探测代码。 | 标题 |
| 2 | 3.15–5.55 | selfprint.ts：1,357 字节， / 一份真实的 TypeScript 源码。 | 源码卡滚动 |
| 3 | 5.65–8.05 | 每条工具链只把 toString() 看到的自己 / 打印出来，不写一行探测。 | 源码卡 + 特征 |
| 4 | 8.25–11.70 | 10 条成功、1 条报错，输出分成 9 组： / 源码没变，自画像各不相同。 | 九宫格 |
| 5 | 12.35–15.50 | 规则三条：同一份源码；不探测工具链； / 只让工具链自己的表示说话。 | 三规则卡 |
| 6 | 15.65–19.35 | 类型擦除、enum/namespace 降级、printer 缩进—— / 差异不是猜的，是转译留下的。 | 源码节选 + 输出 |
| 7 | 19.45–24.55 | 同一段源码过同一条流程： / printer 和 minify 各留下一份指纹。 | 流程 + 差异卡 |
| 8 | 26.25–29.10 | Bun：run 与 build 都是 468 B， / 逐字节完全相同。 | Bun |
| 9 | 29.25–31.95 | Deno 465 B，与 Bun 只差两处： / 空格和 (x)=>。 | Deno |
| 10 | 32.05–35.05 | Node 26 只做 strip-only：enum 直接报错； / 可擦除版用等量空格补位。 | Node |
| 11 | 35.15–37.95 | tsc 用 4 空格缩进，还保留括号； / 只有它真的做类型检查。 | tsc |
| 12 | 38.05–40.75 | esbuild 把类字段搬到 constructor 后； / 同样 468 B，文本却不同。 | esbuild |
| 13 | 40.85–43.55 | swc 也是 4 空格，但写成 ){ 和 (x)=>， / 503 B。 | swc |
| 14 | 43.65–46.45 | tsx 压成一行，还注入 / static{__name(this,"Counter")}。 | tsx |
| 15 | 46.55–49.25 | Babel 的类里只剩 #n， / 箭头写成 x => x + 1。 | Babel |
| 16 | 49.35–52.40 | 两个 minify 都改名：Bun 是 class t， / esbuild 是 class u。 | minify |
| 17 | 53.35–56.05 | 读指纹：这段匿名输出， / 来自哪条工具链？ | 指纹 01 遮罩 |
| 18 | 56.15–58.85 | tsx：static{__name(this,"Counter")}， / 只有它注入这个命名辅助。 | 指纹 01 揭晓 |
| 19 | 58.95–61.55 | 4 空格缩进加保留括号：这是 tsc。 | 指纹 02 |
| 20 | 61.65–63.90 | 类型位换成等量空格：Node strip-only。 | 指纹 03 |
| 21 | 64.35–67.25 | 但自画像不是 quine：quine 要求 / 输出逐字节等于源文件。 | 对比卡 |
| 22 | 67.35–70.55 | 这份 80 字节的 quine.js 用 f.toString() / 重建自己：不读文件，不靠分支。 | quine.js 文件卡 |
| 23 | 70.70–74.40 | 11 条管线里 8 条原样打印自己， / 3 条把它改坏。 | 矩阵 |
| 24 | 74.60–77.30 | 3 条 FAIL 都输在文本：改名、去空格， / 输出都是 78 B。 | FAIL 明细 |
| 25 | 78.40–80.95 | 这就是 selfprint CLI：零依赖，单文件， / 镜像自带。 | CLI 字标 |
| 26 | 81.05–83.65 | 四条命令：看自画像、判一致、固定点、环境。 | 命令卡 |
| 27 | 83.80–88.45 | check 可以接进 CI：期望一致返回 0， / 不一致返回 1；宿主用 --image 调完整工具链。 | 终端 |
| 28 | 88.60–91.35 | 只覆盖这 11 条管线， / 版本固定 2026-12-21。 | 边界卡 |
| 29 | 91.50–93.65 | 源码没变，变的是工具链留下的表示。 | 收尾 |

字幕支持单行/两行（`text` 中的 `\n`），画面 38px 自动缩小至不超 1720 px；片尾 93.7–96.0 s 无字幕（署名卡）。

## 5. 诚实边界

- **自画像不是 quine**：`selfprint.ts` / `selfprint-strip.ts` 只让工具链打印它们看到的转译后文本；真 quine 判定只使用 `cli/test/fixtures/quine.js`（80 B）。
- **版本快照**：所有数字来自 2026-12-21 本机容器（`toolchain-variants:local`，wslc 3.1.0.0 / linux amd64）实跑并写入 `results/report.json` 与 `quine-snapshot.json`；升级任一工具链，文本、字节数与哈希都可能变化，片尾与脚本均标明日期。
- **只覆盖 11 条管线**：包含 Bun/Deno/Node/tsc/esbuild/swc/tsx/Babel；不代表所有 JS/TS 工具链，也不包含 Jest、Vite 等未入镜像的工具。
- **Node 报错是结果不是缺陷**：Node v26.15.1 原生 strip-only 不支持 enum；可擦除版 `selfprint-strip.ts` 在 11 条管线全部成功（7 组）。
- **宿主不完整**：宿主只有 2/11 管线可用；完整 11 条需 `--image` 或容器内 `selfprint`；冒烟结果 host 14/14（2/11）、container 21/21（11/11）见 `toolchain.json`。
- **C++ 探针不入主线**：`g++`/`clang++`/`zig c++` 输出只保存在 `data.cpp`，影片主线只讲 TS/JS。
- **已导出、未发布**：成片 `out/selfprint-16x9.mp4`（96 s、2,880 帧、带程序化配乐 AAC 192k 音轨）已导出并通过 ffprobe / ebur128 核验；无旁白；未上传平台，站点 `site/series.js` 尚未加入视频 05。MP4、WAV、SRT、data.js 与抽帧 PNG 在 gitignore 范围，不随仓库提交。
- **字幕时间不自动断言**：`timeline.mjs` 人工维护，`extract-data.mjs` 断言的是数据哈希/字节/组数/quine 计数等事实，不声称自动校验字幕时间。

## 6. 常用命令

```sh
node video/selfprint/extract-data.mjs
node video/selfprint/render.mjs --stills 1.5,5,10,14,18,22,27.5,30.5,33.5,36.5,39.5,42,45,48,50.5,54.5,57.5,60,62.8,65.5,69,73,76,79.5,82.3,85.5,90,92.5,95
node video/selfprint/music.mjs              # 程序化配乐 -> video/selfprint/out/selfprint-bgm.wav（48 kHz 立体声，96.0 s）
node video/selfprint/render.mjs --music video/selfprint/out/selfprint-bgm.wav   # 带配乐成片 -> video/selfprint/out/selfprint-16x9.mp4
# node video/selfprint/render.mjs           # 同参数但不带 --music，静音无音轨
# 注意：--music 路径按当前工作目录解析；在 video/selfprint/ 目录下可用 out/selfprint-bgm.wav
# 重新生成 quine 快照（容器镜像 toolchain-variants:local 已构建时）
node experiments/toolchain-variants/cli/selfprint.mjs quine experiments/toolchain-variants/cli/test/fixtures/quine.js --json --image toolchain-variants:local
```

## 7. 字幕与交互

- 字幕 29 条，唯一时间源在 `timeline.mjs` 的 `SUBS`，写入 `data.js` 与 `out/selfprint.srt`；画面读取 `D.subs` 绘制单行/两行字幕与底部渐变。
- 场景页支持空格暂停/继续、←/→ 逐帧、拖动进度条定位；`?export=1` 隐藏 UI 并暴露 `window.__grab / __renderAt / __ready` 给 `render.mjs`。

## 8. 版本与后续

- 2026-12-21：视频 05 首版 HTML 分镜与脚本完成；实验镜像与 CLI 已推送（commit `39f5d9c`）。
- 2026-12-21 压缩：删掉 no-eol 段落，以及重复的 C0 统计条形图、C1 版本名册、C2 末尾双九宫格汇总、C3 答案汇总卡、C5 CI/冒烟三卡；字幕改短并整体收紧，最终 **96 s / 6 章 / 29 条字幕 / 2,880 帧**。
- 2026-12-21 配乐与出片：新增 `music.mjs`（程序化配乐，对齐 `timeline.mjs` 的 29 段 pad 与 C0–C5 全部视觉 cue），`render.mjs` 增加 `--music`（映射视频流与音频流，AAC 192k）；导出带配乐成片 96.000 s / 2,880 帧 / 23,699,481 B / SHA-256 `dfdb7293fb42…`，音轨 AAC 48 kHz 立体声 192 kbps，-24.5 LUFS / LRA 2.3 LU / 真峰值 -7.5 dBFS；脚本、规划与 `plans/README.md` 同步并推送。MP4、WAV 不入库。
- 后续可选：补旁白；把视频 05 加入 `site/series.js` 与站点构建并发布；在更多机器上用 `--image` 复现快照（会更新版本行）。以上均未擅自执行。
