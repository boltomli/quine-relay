# 换介质接力（Media Relay）— 新 demo 设计与视频 04 方案

> **状态：P1–P4 已实现并实测通过（2026-12-20）；视频 04 分镜已导出并通过成片校验（修订版 134 s，已发布到 B 站 BV1LuUyzREBM）。2026-12-22 用 `wslc` 重跑 8 棒后重新导出成片（134 s，21,972,812 B，SHA-256 `c58f3ac5…`）；已上站卡片并填 B 站 embed 与外链，分镜已上站（`scenes/media-relay/index.html`）。**
> 承接视频 03《Chrono-Relay》结尾预告「换介质接力：让图片、文档、声音都来传一棒」，四枚介质胶囊为 **PNG · Piet / PostScript / MIDI / XSLT·SVG**。
> 基准代码库：**`boltomli/quine-relay` 的 `plan/videos-and-remix` 分支**（上游 `mame/quine-relay`，MIT License）。本文件只做规划，不改 `QR.rb`、`Makefile`、根 `Dockerfile`、`src/` 等任何仓库生成物，不含实现代码。
> **已拍板（2026-12-20 修订）**：
> 1. **主线 = 8 棒花插环**（比 10 棒更轻；去掉 Makefile 与 AWK，四类已有介质全保留）。
> 2. **视频切入 = Piet PNG 冷开场**（一张图打印出代码）。
> 3. **不做实时音频合成**——ChucK / SuperCollider / Csound / Strudel / Sonic Pi / Glicol / Faust 均不进本期；音频只保留原版已有的 **MIDI / Velato**。
> 4. **本轮先不安装、不跑原型**（后续已按此安装并跑通，见 6.7–6.8）；开发环境**定案为「唯一 Dockerfile 配方」**：macOS 本地用 **Colima**（Lima 底座）跑它、Windows 用 Docker Desktop（WSL2 Linux 容器）或 CLI 兼容的 `wslc` 跑它、Linux CI 直接跑它——三端同一套 `docker build` / `docker run`（`wslc` 已实测，见 6.10）。直接 Lima / UTM 作兜底，Podman / Nix 不采用（对比见 6.5）。此前只在临时目录用已有的 `gs`/`xsltproc`/`make` 验证过包装器字符串（未安装任何工具）。
> 5. **新 demo 单独做自己的环**（`demo/media-relay/`），不改 Chrono-Relay 12 棒年代环，将来是否合并另说或不必合并。
> 6. **AWK 与 Makefile 不进主线，已定**：只作为「可选扩展棒」写在文档里，不参与 8 棒主案与视频主线。
> 7. **视频硬要求**：图片与音频都要得到展示——Piet PNG 要有整图/放大展示；MIDI 除了音符渲染，**必须在成片里真的出声**（见 5.1）。

## 1. 目标与判定标准

- **一句话**：把「一棒」从「文本语言打印下一棒源码」扩展为「一种介质/载体携带下一棒程序，按该介质的方式执行后输出下一棒源码」——文档、图片、声音各来传一棒，最后回到普通文本，闭合成环。
- **「换介质」不是新造**：原版 `src/code-gen.rb` 本来就有 PostScript、XSLT、PHP→Piet PNG、Vala→Velato(MIDI)、Makefile 等节点；本期把**原本零散在 128 棒里的介质节点**拎出来，独立组成一条 8 棒花插小环，再夹入普通文本语言做呼吸位。
- **判定标准**（每一条都是硬条件，后续原型逐条验证）：

| # | 标准 | 具体含义 |
| --- | --- | --- |
| 1 | 单步可执行 | 给定上一棒产物，能用执行命令确定性地得到下一棒（stdout 或写出文件） |
| 2 | 载体即程序 | 本棒程序以该介质形式存在（`.ps` / `.xslt` / `.png` / `.mid` / `.vala` 等），不是「调外部数据」 |
| 3 | 逐字节 | 本棒输出与下一棒源文件逐字节相等（含换行、无 BOM） |
| 4 | 确定性 | 同输入同输出，可重跑第二圈 |
| 5 | 可校验 | 每棒有 `check` 约束（字符集 / 括号 / CDATA / 引号等），沿用原版 `CodeGen#check` 思路 |
| 6 | 可拍摄 | 介质形态在画面/声音上有辨识度（图、谱、终端输出） |
| 7 | 诚实标注 | 谁是「执行者」写清楚：XSLT 的执行者是 `xsltproc`、SVG 只是渲染预览；MIDI 的执行者是 `Vlt.exe`；Piet PNG 的执行者是 `npiet`；二维码/PDF 不当独立语言棒 |

- **术语**：沿用既有约定，代码字段用 `tool`，对外称「执行命令」/「工具」；C/C++ 用 `gcc`/`g++`。

## 2. 原版已有的介质节点与保留范围

以下均来自本分支 `src/code-gen.rb`（未改动）；「当前工具链」为事实状态，缺失项按第 6 节环境方案准备、第 7 节原型顺序验证：

| 介质类别 | CodeGen | 源码 | 执行命令（`Cmd`） | `check` 约束 | 依赖 | 当前工具链 | 在 8 棒环里的位置 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 文档 / 页面语言 | `PostScript` | `src/code-gen.rb:141` | `gs -dNODISPLAY -q QR.ps > OUTFILE` | `prev.match?(PARENS)`；`Code = "(#{Q[PREV,B]})print quit"` | `ghostscript` | `gs` 可用 | 第 2 棒 |
| 图片 | `PHP_Piet` | `src/code-gen.rb:166` | 两步：`php QR.php > OUTFILE`（生成 128 行 PNG）→ `npiet QR.png > OUTFILE` | `prev` 字节只能是 `10` 或 `0x20..0x7e` | `php-cli` + `npiet` | 两者均未装；`vendor/npiet-1.3e.tar.gz` 在库 | 第 4 棒 |
| 文档 / 样式表 | `XSLT` | `src/code-gen.rb:1458` | `xsltproc QR.xslt > OUTFILE` | 禁止 `]]>` 与 XML 1.0 控制字符；CDATA 内嵌 `PREV` | `xsltproc` | `xsltproc` 可用 | 第 6 棒 |
| 音频（乐谱） | `Vala_Velato` | `src/code-gen.rb:1571` | 两步：`valac QR.vala && ./QR > OUTFILE`（生成 `QR.mid`）→ `mono vendor/local/bin/Vlt.exe /s QR.mid && mono QR.exe > OUTFILE` | 由 Velato 的 MIDI 音符编码约束 | `valac` + `mono` + `vendor/Velato_0_1.zip` | `valac`、`mono` 未装；`vendor/Velato_0_1.zip` 在库、`vendor/local/bin/` 为空 | 第 8 棒 |
| 文档 / 构建脚本 | `Makefile` | `src/code-gen.rb:427` | `make -f QR.mk > OUTFILE` | 原版：要求 `prev` 无换行（单行 `echo`）；改 `printf` 格式串包装可承载多行（已验证） | `make` | `make` 可用 | **可选扩展棒（不进 8 棒主线）** |

- **保留口径**：四类已有介质（PostScript、XSLT、PHP→Piet PNG、Vala→Velato）全部进 8 棒主线；`Makefile` 不丢，作为**可选扩展棒**（见第 4 节），将来想加回主线就直接插在 XSLT 与 Perl 之间或收尾之前。
- **SVG 的位置**：`XSLT` 是可执行的一棒（执行者 `xsltproc`）；SVG 是展示层——生成器可顺手把「环的进度/介质图标」渲染成一张 SVG 海报给画面用，**不进闭环、不当独立语言棒**。
- **已排除的彩蛋记录**（保留备查，不进本期）：`src/code-gen-pool.rb:119-126` 的排除清单里第 126 行是 `# - chuck: audio programming language`；ChucK 是原版明确排除的实时音频合成语言，本期不做实时合成，故不采用。

## 3. 新 demo 设计：`demo/media-relay/`（独立 Q-free 环）

- **独立**：新建 `demo/media-relay/`，与 `demo/chrono-relay/`（12 棒年代环）互不依赖、互不改动；《Chrono-Relay》12 棒保持原样。将来若想合并，可把本 demo 的 4 个介质棒挑进 Chrono 环，也可以各留各的。
- **机制**：沿用 Chrono-Relay 的 **Q-free** 路线（无共享表 Q，不冒充原版 `QR.rb` 的嵌套 + 压缩）：
  - 中心端点是 **JavaScript 生成器**：`f.toString()` 自打印（`f=` + `f.toString()` + `;f()`），生成器里写好各介质包装器函数；
  - 其余 7 棒是**字面包装器 / 介质包装器**：把下一棒完整源码原样嵌进本介质程序；
  - 每棒真实执行，stdout 与下一棒源文件逐字节比较；最后一棒（Vala→MIDI→Velato）打印回 JavaScript 生成器；再跑一次生成器验证第二圈一致；
  - 任意一跳不一致 → 非零退出码。
- **目录草稿**：`demo/media-relay/README.md`、`media-relay.mjs`（生成器与包装器）、`run.mjs`（逐跳执行 + 校验，写 `run/report.json`）、`doctor.mjs`（检查执行命令）、`toolchain.json`（版本/来源清单，见第 6 节）；`steps/` 与 `run/` 为生成物，已被 `.gitignore` 的 `/demo/*/steps/` 与 `/demo/*/run/` 忽略。
- **包装器编码要点**（生成器内实现，均已考虑原版 `check` 兼容）：

| 包装器 | 做法 | 约束 / 备注 |
| --- | --- | --- |
| `psW(next)` | 把 `next` 编进 PS 字符串（转义 `\`、`(`、`)`）；开头 `dup print` 输出到 stdout，其余指令在 792×612 横版浅色页面上排印标题、8 棒环、全文等宽排版与 `PRINTED BY gs` 红框印章 | `gs -dNODISPLAY -q` 逐字节还原 stdout；`gs -sDEVICE=pdfwrite` 输出单页 `02_qr.pdf`（1 页 792×612 横版）；多行、括号、反斜杠、引号、`$`、`%` 均逐字节还原 |
| `xsltW(next)` | `<xsl:stylesheet>` + `<output method='text'/>` + `<x xmlns='z:'><![CDATA[ … ]]></x>` | 已验证；`next` 不得含 `]]>` 或 XML 非法控制字符 |
| `rubyW(next)` / `perlW(next)` | heredoc（自动避开冲突结束标记） | 同 Chrono-Relay 已验证做法 |
| `pythonW(next)` | `sys.stdout.write(JSON.stringify(next))` | 纯 ASCII + LF |
| `phpPietW(next)` | 复用原版 `PHP_Piet` 思路：PHP 生成 128 行 PNG → `npiet` 执行输出 `next` | `next` 必须是 `10` 或 `0x20..0x7e`（本环的 Python 文本包装器满足） |
| `valaW(next)` | 复用原版 `Vala_Velato` 思路：Vala 写出 MIDI → `Vlt.exe` 编译运行打印 `next` | 需 `valac` + `mono` + `vendor/local/bin/Vlt.exe`；`next` 为纯 ASCII + LF |
| （可选扩展）`makeW(next)` | `a:;@printf ' … '`：`\`→`\\`、`%`→`%%`、换行→`\n`、`'`→`'\''`、`$`→`$$` | 已验证；支持多行；仅当加回 Makefile 扩展棒时使用 |
| （可选扩展）`awkW(next)` | `BEGIN { printf "%s", " … " }`，转义 `\`、`"`、换行 | 纯 ASCII + LF；仅当加回 AWK 扩展棒时使用 |

> 说明：本 demo 的包装器比原版更宽松（PS 转义括号、Makefile 支持多行），因此不需要原版 `Q` / `ABBREV` / Re-Pair / `uroboros.txt` 那套压缩；这是**独立玩法 demo** 的定位，不声称是原版机制。

## 4. 环的顺序：花插 8 棒（主案）

| 执行序 | 棒 | 介质类别 | 程序形态 | 执行命令 | 打印目标（下一棒） | `check` 约束 |
| --- | --- | --- | --- | --- | --- | --- |
| 01 | JavaScript 生成器 | **文本**（锚点） | `01_gen.js` | `node 01_gen.js` | `02_qr.ps` | 纯 ASCII + LF；`f.toString()` 自打印 |
| 02 | PostScript | **文档**（页面语言） | `02_qr.ps` | `gs -dNODISPLAY -q 02_qr.ps`（stdout）；`gs -sDEVICE=pdfwrite 02_qr.ps -o 02_qr.pdf`（打印页） | `03_wrap.rb` / `02_qr.pdf` | 括号/转义已由生成器处理；页面为单页 792×612 横版 |
| 03 | Ruby | **文本** | `03_wrap.rb` | `ruby 03_wrap.rb` | `04_qr.php` | heredoc 结束标记不冲突 |
| 04 | PHP → Piet PNG | **图片** | `04_qr.php` → `04_qr.png` | `php 04_qr.php > 04_qr.png`，再 `npiet 04_qr.png` | `05_wrap.py` | 下一棒源字节只能是 `10` 或 `0x20..0x7e` |
| 05 | Python 3 | **文本** | `05_wrap.py` | `python3 05_wrap.py` | `06_qr.xslt` | 纯 ASCII + LF |
| 06 | XSLT（附 SVG 预览） | **文档**（XML 样式表） | `06_qr.xslt` | `xsltproc 06_qr.xslt` | `07_wrap.pl` | 下一棒源码无 `]]>`、无 XML 控制字符 |
| 07 | Perl 5 | **文本** | `07_wrap.pl` | `perl 07_wrap.pl` | `08_qr.vala` | heredoc 结束标记不冲突 |
| 08 | Vala → MIDI → Velato | **音频**（乐谱） | `08_qr.vala` → `08_qr.mid` | `valac 08_qr.vala && ./08_qr > 08_qr.mid`，再 `mono vendor/local/bin/Vlt.exe /s 08_qr.mid && mono 08_qr.exe` | `01_gen.js`（**闭合**） | 下一棒源为纯 ASCII + LF |

**介质排列**（把「文本」当呼吸位，介质不扎堆）：

```
文本(JS 生成器) → 文档(PostScript) → 文本(Ruby) → 图片(Piet PNG)
→ 文本(Python 3) → 文档(XSLT) → 文本(Perl 5) → 音频(MIDI/Velato) → 回到 文本(JS 生成器)
```

- 介质顺序为 **文档 → 图片 → 文档 → 音频**，每两个介质之间都夹一棒普通文本语言（JS / Ruby / Python 3 / Perl 5）。
- 文本锚点全部是成熟、已可用的执行命令（`node`、`ruby`、`python3`、`perl`），可在失败时定位是「介质棒的问题」还是「接力框架的问题」。
- 每棒源码仍是「自己 + 下一棒完整源码」的嵌套字面量：`08 Vala` 里包着 `01_gen.js`，`07 Perl` 里包着 `08 Vala`，`06 XSLT` 里包着 `07 Perl`……一路收进 JS 生成器；第二圈一致即闭合。
- **可选扩展**：想扩成 10 棒时，把第 9 棒 AWK（文本）和第 10 棒 Makefile（文档）接在 Vala 之后（原 10 棒版）；不进本期主线。

## 5. 切入（视频开场与实测起点）

- **实测 / 闭环起点**：`01_gen.js`（JavaScript 生成器）——第 8 棒 Vala→MIDI→Velato 必须打印回它，闭环锚点在此，与 Chrono-Relay 的做法一致（`run.mjs` 从此起跑，逐字节比对，再跑第二圈）。
- **视频冷开场（切入，已确认）**：把环**切在第 4 棒 Piet PNG 上**——
  1. 首屏只给一张 128 行的彩色图（`04_qr.png`）；
  2. 一行命令 `npiet 04_qr.png`，终端吐出一段 Python 代码；
  3. 旁白/字幕点题：「这张图不是插图，它是这一环的第 4 棒；它打印的是下一棒。」
  4. 再拉出整条花插环：文本 → 文档 → 文本 → 图片 → 文本 → 文档 → 文本 → 声音 → 回到文本。
  - 理由：图片是四枚预告胶囊里最反直觉的一枚（「图会打印代码」），冷开场用它最抓人；随后正文再从文本锚点起跑，让观众有秩序地看完「近（PostScript，几乎就是文本）→ 远（图片）→ 中间（XSLT 文档）→ 声音（MIDI）→ 回到文本」的交替节奏。
- **章节候选**（7 章，时长与字幕条数待实现后定）：
  - C0 冷开场：一张图打印出代码（Piet PNG 整图全屏 → `npiet` 输出）
  - C1 原版已有的介质节点（PostScript :141 / PHP_Piet :166 / XSLT :1458 / Vala_Velato :1571；Makefile :427 作可选扩展注记）
  - C2 花插 8 棒：顺序与「文本 ↔ 介质」交替表
  - C3 实测前半（01–04）+ **打印页与图片展示**：JS → PostScript → Ruby → PHP/Piet PNG（PostScript 页停留 55.0–61.7 s：左卡两个 device + 右侧整张 `02_qr.pdf` 浅色横版页图；图片整图 + 放大列高/色块讲解 + `npiet` 输出）
  - C4 实测后半（05–08）+ **MIDI 出声**：Python → XSLT → Perl → Vala 生成 `.mid` → 音符渲染 **并播放 MIDI 慢放重排** → `Vlt.exe` 执行
  - C5 闭环与第二圈：8/8 逐字节 + 第二圈一致；附 SVG 预览
  - C6 收尾：新 demo 独立（`demo/media-relay/`），不改 Chrono-Relay 12 棒；**不预告后续，先停在这里**（结尾胶囊「先停在这里 · 8 棒实测闭环」）
- **制作路线**：沿用视频 03——`video/media-relay/`，`extract-data.mjs` 断言、单文件 HTML + Canvas 确定性渲染、`music.mjs` 程序化配乐、`render.mjs` 导出 MP4 与 SRT；成片与中间产物 gitignore，不主动发布。本期的特殊工序：`08_qr.mid` 要渲染成音频并混入成片音轨（见 5.1）。

### 5.1 素材硬要求：图片要展示、MIDI 要出声

| 素材 | 展示要求（画面） | 出声要求（成片音轨） | 验收 |
| --- | --- | --- | --- |
| **图片：Piet PNG**（第 4 棒 `04_qr.png`） | 至少两处可见：C0 冷开场整张 128 行 PNG 全屏出现；C3 进入第 4 棒时再次展示整图，并放大一列/一段讲清「列高 = 字节」、`npiet 04_qr.png` 真跑出 Python 代码 | 无需声音 | 成片抽帧可见完整 PNG 与放大细节；不是只出现文件名或缩略图 |
| **音频：MIDI / Velato**（第 8 棒 `08_qr.mid`） | 画面要有音符渲染（钢琴卷轴/音符序列，与 MIDI 事件同步） | **必须真的出声**：把 `08_qr.mid` 的真实音符序列（取开头 8 个字符 72 音，慢放重排为柔和音色）渲染为音频并混进成片，不能只做乐谱/音符渲染 | 成片该段能听到 MIDI 慢放重排（非静音、不是只有 BGM）；音符画面与声音对位；`ffprobe` 有 AAC 音轨、分段响度检查非静音 |

- **MIDI 出声实现**（推荐零新装路线）：新增 `video/media-relay/midi-render.mjs`——直接解析 `08_qr.mid` 的 MIDI 事件（note on/off、delta time、division），全量 71,145 音符核对后，取开头 8 个字符（`f = ( d u m p )`，72 个音符）做慢放重排：每 75 ms 一音、每组 9 音后留 100 ms 组间空档（组跨度 0.775 s）、尾部自然衰减到 6.5 s；bell 音色叠加（基频 + 2/3/4 次泛音 + 指数包络）+ 微失谐/颤音 + 左右声道 spread + 短 Schroeder 混响，确定性、无外部素材；备选 `timidity 2.15.0` 或 `fluid-synth 2.6.4` + SoundFont（brew 可查，需额外安装与素材，非首选）。原速 960 音符/秒版本在首版成片里实测偏吵偏长，修订版改为慢放重排。
- **混音**：`render.mjs` 封装时在 C4 的 MIDI 播放窗口把 `media-relay-bgm.wav` ducking 压低，MIDI 慢放保持清晰；`music.mjs` 同时在同一时间窗（92–98.5 s）留空不铺 pad/bass。
- **诚实标注**：这盘 MIDI 同时是一个 Velato 程序，播放的是它的真实音符序列的慢放重排（不是另作的配乐）；字幕/旁白写明「听听这盘 MIDI 慢放后的开头 8 个字符：它既是一段声音，也是一个 Velato 程序」，画面上标明「慢放重排（开头 8 个字符）/ 原速 960 音符/秒 · 慢放每 75 ms 一个音」，随后让完整 MIDI 执行后打印 `01_gen.js`。
- **配乐与声画**：沿用 `music.mjs` 程序化配乐；C4 播放 MIDI 时画面同步波形/电平条由实际 WAV 数据驱动（不造假动画）。

## 6. 开发环境控制方案（已落地：Dockerfile 唯一配方 + Colima；执行记录见 6.7–6.8）

**目标**：不污染宿主环境、版本可复现、失败可回滚；新增物只落在 `demo/media-relay/` 与已被忽略的 `vendor/local/`；不改 `src/`、`QR.rb`、根 `Makefile`、根 `Dockerfile`、全局 PATH/配置。

### 6.1 依赖盘点（事实状态）

| 类别 | 工具 | 8 棒环用途 | 当前状态 | 以后从哪来 |
| --- | --- | --- | --- | --- |
| 已有可用 | `node`、`ruby`、`python3`、`perl` | 文本锚点 01 / 03 / 05 / 07 | 可用 | 系统已装，无需新增 |
| 已有可用 | `gs`（Ghostscript） | 02 PostScript | 可用 | 系统已装 |
| 已有可用 | `xsltproc` | 06 XSLT | 可用 | 系统已装 |
| 已有可用 | `gcc`、`make`、`unzip` | 构建 `npiet`、解压 Velato | 可用 | 系统已装 |
| 待隔离准备 | `php`（`php-cli`） | 04 生成 PNG | 宿主未装；容器内 `php-cli` 8.5.4（6.8） | 容器 apt `php-cli` / 或 brew `php`（8.6.1） |
| 待隔离准备 | `npiet` | 04 执行 Piet PNG | 宿主未装；容器内由 `vendor/npiet-1.3e.tar.gz` 构建为 v1.3e with PNG support（6.8） | `make -C vendor local/bin/npiet` 构建到 `vendor/local/bin`（已被 `vendor/.gitignore` 忽略） |
| 待隔离准备 | `valac` | 08 生成 MIDI | 宿主未装；容器内 0.56.18（6.8） | 容器 apt `valac` / 或 brew `vala`（0.56.19） |
| 待隔离准备 | `mono` | 08 运行 `Vlt.exe` / `QR.exe` | 宿主未装；容器内 `mono-devel` 6.14.1（6.8） | 容器 apt `mono-devel` / 或 brew `mono`（6.14.1） |
| 待隔离准备 | `Vlt.exe`（Velato） | 08 执行 MIDI | 宿主未装；容器内由 `vendor/Velato_0_1.zip` 解压到 `vendor/local/bin`（6.8） | `make -C vendor local/bin/Vlt.exe` 解压到 `vendor/local/bin` |
| 虚拟化 | `UTM.app` 5.0.9 + `utmctl` | 兜底方案（6.5） | 已装；**当前未注册任何 UTM 虚拟机** | 仅在 Colima/Docker 不可用时才建 UTM 里的 Ubuntu VM |
| 隔离环境（定案，已装） | `colima` + `docker` CLI | L2 本地 macOS 容器运行时，跑同一 Dockerfile（6.5） | `colima 0.10.3`、`lima 2.3.1`、`docker` CLI 29.10.2；已安装并运行（6.7 / 6.8） | `brew install colima docker` → `colima start` → `docker build/run` |
| Windows 端（定案） | Docker Desktop（WSL2 Linux 容器）或 **`wslc` 3.1.0.0**（CLI 兼容 docker，已实测） | L2 Windows 容器构建/运行 | 无 Docker Desktop；`wslc 3.1.0.0` 已装并跑通（6.10） | 同一 `docker build/run`；镜像源用 `--build-arg BASE_IMAGE=…`，CRLF 由 `.gitattributes` + Dockerfile 归一化（见 6.5 / 6.10） |
| 其它容器/包管理 | `podman`（brew 6.2.1，依赖 krunkit 1.3.2）、`nix`（无 brew formula，需单独安装器）、`orbstack`、直接 `lima`（被 Colima 依赖自动安装） | — | 均未装 | 不采用直接使用（对比见 6.5；Lima 仅作 Colima 底座/兜底） |

> 原版仓库的既有约定可直接复用：根 `Makefile` 把 `vendor/local/bin` 放在 `PATH` 最前；`vendor/Makefile` 已定义 `local/bin/npiet` 与 `local/bin/Vlt.exe` 两个目标；根 `Dockerfile` 用 `ubuntu:26.04` + apt 包 + `make -C vendor`。新 demo 照此办理，但**不修改**这些既有文件。

### 6.2 四层环境控制（从紧到松）

| 层级 | 做法 | 好处 | 前提 / 代价 | 建议 |
| --- | --- | --- | --- | --- |
| **L0 只检测** | `demo/media-relay/doctor.mjs` 检查各项执行命令是否存在并打印版本；缺失只提示、不自动安装、不写系统；输出 `toolchain.json` 所需字段 | 零副作用，随时可跑 | 只报告不能执行 | **先做、常驻** |
| **L1 仓库内隔离前缀** | 复用 `vendor/local/`：只构建 `npiet` 与 `Vlt.exe` 到 `vendor/local/bin`（已被忽略）；demo 运行时显式使用绝对路径/临时 `PATH`，不改全局 PATH；`php`/`valac`/`mono` 若走宿主安装则记入 `toolchain.json` 版本清单 | 轻量、可删、不污染全局 PATH；与原版 `Makefile` 机制一致 | `php`/`valac`/`mono` 仍需宿主包管理器安装（不在仓库内） | 轻量本地运行备选 |
| **L2 统一 Dockerfile（定案）** | **唯一配方**：`demo/media-relay/Dockerfile`（`FROM ubuntu:26.04@sha256:<pin>`，只 COPY `vendor` 构建文件与 `env` 到 `/opt/media-relay` 构建工具链，烘焙 demo `*.mjs`/`toolchain.json` 到 `/work/demo/media-relay`，不拷整 repo）+ `Dockerfile.dockerignore` + `env/packages.txt`（apt 最小集合：`nodejs ruby python3 perl ghostscript xsltproc php-cli valac mono-devel gcc make unzip ca-certificates`）+ `env/provision.sh`（apt 安装 + `make -C vendor local/bin/npiet local/bin/Vlt.exe`）。三端同一命令：`docker build -f demo/media-relay/Dockerfile -t media-relay .` → `docker run --rm media-relay node demo/media-relay/run.mjs`。**macOS 本地**用 Colima 提供 Docker CLI；**Windows** 用 Docker Desktop 或 `wslc`（CLI 兼容，6.10）；**Linux CI** 直接 docker build/run | 三端同一配方、同一命令；宿主 macOS 只装 `colima` + `docker` 两个 brew 包，其余工具全在镜像内；镜像 digest 钉死版本；容器 `--rm` 即用即弃 | 首次拉 Ubuntu 镜像与 apt 安装耗时；arm64 上 `mono-devel`/`valac` 是否齐需首次构建验证（不齐可 `--platform linux/amd64` 或 Colima `--arch x86_64` 跑同一 Dockerfile，慢但包全）；**Windows 的 LF 由 `.gitattributes` 与 Dockerfile 归一化兜底**（见 6.5 / 6.10） | **定案：Dockerfile 唯一配方 · macOS=Colima · Windows=Docker Desktop · CI=同镜像** |
| **L3 Nix / Devbox** | `flake.nix`/`shell.nix` 锁定 nixpkgs | 最强版本锁定、native 二进制 | 需单独装 Nix（无 brew formula）；mono 在 aarch64-darwin 历史上 broken（nixpkgs 注释：6.12.0.129 起才修复）；与 Linux CI 不同源 | 不采用（记录参考） |

### 6.3 版本锁定与清单

- `demo/media-relay/toolchain.json` 字段：`tool`（逻辑名）、`command`（执行命令）、`source`（`preinstalled` / `apt:<包>` / `vendor:tar.gz` / `vendor:zip` / `brew:<公式>`）、`testedVersion`（原型跑通后回填实测值）、`notes`（约束，如 `npiet 读 128 行列高`）。
- 容器路线：基础镜像用 tag + digest 双重固定（构建时记录 digest 到 `toolchain.json`）；apt 只装最小集合；清掉 apt 缓存减小镜像。
- 仓库内已固定的归档：`vendor/npiet-1.3e.tar.gz`、`vendor/Velato_0_1.zip`；不引入任何未入库的下载脚本或全局配置。
- 原型跑通后，把 `doctor.mjs` 实测版本写回 `toolchain.json`（与 Chrono-Relay 的 `doctor.mjs` 行为一致：只检查与提示，不自动安装）。

### 6.4 产物与清理边界

- 运行产物：`demo/media-relay/steps/`、`demo/media-relay/run/`（已被 `/demo/*/steps/`、`/demo/*/run/` 忽略）；容器路线默认不落盘到宿主，必要时只挂载忽略的 `run/` 取报告。
- 隔离工具：`vendor/local/`（已被 `vendor/.gitignore` 忽略）；清理时只删对应产物（`vendor/local/bin/npiet`、`vendor/local/bin/Vlt.exe`），不轻易跑会波及其它 vendor 目标的整目录清理。
- 不提交 `._*` AppleDouble 文件；暂存时显式列路径（沿用既有约定）。
- 若 L1 需要额外工具前缀，可加 `demo/media-relay/.toolchain/` 并补一条忽略规则；未定前不加。

### 6.5 环境工具比较与定案（Dockerfile 唯一配方 · Colima / Docker Desktop / CI）

**现状（只读核实；设计时快照——后来已安装并实测，见 6.7–6.8）**：`UTM.app` 5.0.9 与 `utmctl` 已装（**无已注册 VM**）；`docker` / `podman` / `colima` / `lima` / `nerdctl` / `orbstack` / `nix` 均未装；`docker` CLI 未装；brew 可查：`lima 2.3.1`（Apache-2.0）、`colima 0.10.3`（依赖 `lima`）、`docker 29.10.2`、`podman 6.2.1`（依赖 `krunkit 1.3.2`）；`nix` 没有 brew formula/cask，需单独安装器。

| 工具 | 模型 | 三端可行性 | 可复现性 | 代价 / 风险 | 结论 |
| --- | --- | --- | --- | --- | --- |
| **Dockerfile + Colima** | **Dockerfile 是唯一配方**；macOS 本地用 Colima（Lima 底座）提供 `docker` CLI；Windows 用 Docker Desktop 或 `wslc`（CLI 兼容，6.10）；Linux CI 直接跑 | macOS：`brew install colima docker` → `colima start` → `docker build/run`；Windows：同一命令；CI：同一命令 | **最高**：镜像 digest 钉死、apt 包与 vendor 构建全在 `env/provision.sh`；三端同一镜像配方 | arm64 上 `mono-devel`/`valac` 是否齐需首次构建验证（不齐用 `--platform linux/amd64` / Colima `--arch x86_64` 跑同一 Dockerfile）；Windows 的 LF 由 `.gitattributes` 与 Dockerfile 兜底；首次拉镜像耗时；registry 不通时用 `--build-arg BASE_IMAGE=…` | **定案：三端统一** |
| 直接 Lima 2.3.1 | 声明式 Linux VM CLI（`lima.yaml` + provision 脚本，不用 Docker） | 仅 macOS/Linux；Windows 不可用（Windows 侧要 WSL2 或虚拟机） | 高（配置进仓库） | 与 macOS 本地 Colima 重复一层；且不能直接复用到 Windows | **兜底**（Colima 不可用时；Colima 本身依赖 Lima） |
| Podman 6.2.1 | OCI 容器 CLI + Linux VM（`podman machine`，经 `krunkit`） | macOS 需 podman machine；Windows 需 Podman Desktop | 中高（兼容 Dockerfile） | 为一条 demo 引入 VM + 容器两层；机器镜像下载大；与 Docker CLI 细节差异 | 不采用（若以后全项目转 OCI 无 Docker 再议） |
| Nix | 包管理器 + devShell / flake，native 二进制 | macOS native（需单独装 Nix）；Windows 需 WSL2；与 Dockerfile 不同源 | 最高（nixpkgs 锁定） | 无 brew formula/cask；`mono` 在 aarch64-darwin 历史上 broken（nixpkgs 注释：6.12.0.129 起才修复，未验证）；多用户 daemon 成本 | 不采用（记录参考） |
| UTM 5.0.9（已有） | GUI 虚拟机 + `utmctl` CLI | 仅 macOS；Windows 不可复用 | 中（文档/快照，非声明式） | 需手工建系统与工具 | **兜底**：Colima/Docker 不可用时，VM 内跑同一 `env/provision.sh` |

**Windows 复用 Dockerfile 的好处（已写入定案）**：Windows 上 Docker Desktop（WSL2 Linux 容器）跑同一 `demo/media-relay/Dockerfile`，`docker build -f demo/media-relay/Dockerfile -t media-relay .` + `docker run --rm media-relay node demo/media-relay/run.mjs` 即可构建并跑通 8 棒环——Linux CI、macOS、Windows 三端完全同一配方，不依赖各平台的本地解释器/编译器。2026-12-20 在 Windows x64 上用 `wslc 3.1.0.0`（不装 Docker Desktop）以同一 Dockerfile 跑通 P1/P2/P3，见 6.10。

**Windows 前置条件与细节**：
- **LF 行尾（已落地）**：仓库根 `.gitattributes` 只有 `linguist-*` 规则，没有 eol 约束；Windows `core.autocrlf=true` 会把 `demo/media-relay/**`、`vendor/Makefile` 换成 CRLF（本机实测 `packages.txt` 的 CR 会让 `apt-get` 找不到包，`.mjs` 的 CR 会触发 `non-ASCII byte in generator source: "\r"`）。现已在 `demo/media-relay/.gitattributes` 写 `* text=auto eol=lf`，并在 `Dockerfile` 里对 `packages.txt`（`tr -d '\r'`）与 `provision.sh` / `*.mjs` / `*.json` / `vendor/Makefile`（`sed -i 's/\r$//'`）做构建期归一化；不改根 `.gitattributes`，二进制归档（`vendor/npiet-1.3e.tar.gz`、`vendor/Velato_0_1.zip`）保持原样。
- **构建上下文忽略**：仓库根作构建上下文时，用 `demo/media-relay/Dockerfile.dockerignore` 排除 `.git`、`._*` AppleDouble、`/video`、`/site`、`/demo/chrono-relay/{steps,run}`、`/demo/media-relay/{steps,run}`，避免把大视频和垃圾文件塞进 context（也防止 AppleDouble 进镜像）；`wslc build` 不读取该文件，见 6.10。
- **容器模式**：必须是 Linux 容器（WSL2 后端），不是 Windows 容器模式。
- 产物仍在容器内（`--rm` 即弃）；要取回 `run/report.json` 用 `docker cp` 或只挂载 `demo/media-relay/run`（已被 `.gitignore` 忽略的目录）。

**定案（写死，不再议）**：

1. **唯一配方 = `demo/media-relay/Dockerfile`**：`ARG BASE_IMAGE=ubuntu:26.04@sha256:<pin>` + `FROM ${BASE_IMAGE}`（换镜像源只需 `--build-arg BASE_IMAGE=<mirror>/...@sha256:<pin>`，digest 不变）、apt 层去 CR、只 COPY `vendor/{Makefile,npiet-1.3e.tar.gz,Velato_0_1.zip}` 与 `demo/media-relay/env` 到 `/opt/media-relay` 并跑 `env/provision.sh --no-apt`（工具链 `npiet` / `Vlt.exe` 在 `/opt/media-relay/vendor/local/bin`）、再烘焙 demo `*.mjs`/`toolchain.json` 到 `/work/demo/media-relay`（不拷整 repo）；配套 `Dockerfile.dockerignore` 与 `demo/media-relay/.gitattributes`。默认运行：`docker build -f demo/media-relay/Dockerfile -t media-relay .` → `docker run --rm media-relay node demo/media-relay/run.mjs`；挂载热运行：`docker run --rm -v "$PWD:/work" media-relay node demo/media-relay/run.mjs`（`hops.mjs` 优先 repo 内 `vendor/local/bin`，缺失回退镜像 `/opt/media-relay/vendor/local/bin`）。
2. **macOS 本地 = Colima**：`brew install colima docker`（`colima 0.10.3` 依赖 `lima 2.3.1`；`docker` CLI `29.10.2`）→ `colima start`（默认 Docker runtime，底层 Lima VM，可用 vz + virtiofs）→ 与 Windows/CI 完全相同的 `docker build/run`。宿主只多这两个 brew 包，不装 Docker Desktop / Podman / Nix。
3. **Windows = Docker Desktop（WSL2 Linux 容器）或 `wslc`（3.1.0.0，CLI 兼容，不装 Docker Desktop 时用）**：同一 Dockerfile 与同一 `docker build/run` 命令；镜像源走 `--build-arg BASE_IMAGE=…`，LF 由 `.gitattributes` 与 Dockerfile 构建期归一化兜底（6.10 实测通过）。
4. **Linux CI = 同一 Dockerfile**：以后写 workflow 时直接 `docker build` / `docker run`。
5. **不改根生成物**：不动根 `Makefile`、根 `Dockerfile`、`src/`、`QR.rb`；新增文件只在 `demo/media-relay/` 下（`Dockerfile`、`Dockerfile.dockerignore`、`.gitattributes`、`env/*`、`toolchain.json`、`doctor.mjs` 等）；`.gitattributes` 规则落在 `demo/media-relay/.gitattributes`（`* text=auto eol=lf`，未改根 `.gitattributes`）。
6. **兜底**：Colima/Docker 不可用 → 直接 Lima（`lima.yaml`）或已装的 UTM + 同一 `env/provision.sh`，配方逻辑不改。

### 6.6 执行时机

**已执行（2026-12-20）**：按以下顺序完成——**L0 `doctor.mjs` → `brew install colima docker` + `colima start` → `docker build -f demo/media-relay/Dockerfile -t media-relay .` → 第 7 节 P1 / P2 介质棒验证 → P3 合成 8 棒环 → P4 视频分镜（含图片展示 + MIDI 出声）**；结果见 6.7 / 6.8 / 6.9。

### 6.7 环境实测记录（2026-12-20：Colima 容器跑通 Chrono-Relay 12 棒）

**已安装并启动**：`colima 0.10.3`、`lima 2.3.1`、`docker` CLI `29.10.2`（server `29.5.2`）；VM = Ubuntu 24.04 aarch64（Colima 默认镜像），macOS Virtualization.Framework，`virtiofs` 挂载，4 CPU / 4 GB / 20 GB 磁盘。

**验证方式**：用最小 `ubuntu:26.04` Dockerfile 在临时上下文安装 Chrono 12 棒所需工具（不改仓库、不改 demo），`docker run --rm chrono-relay-test node run-qfree.mjs`：

- `doctor.mjs` 11 项全部 ok：gcc/g++ 15.2.0、mawk 1.3.4、Perl 5.40.1、Bash 5.3.9、Python 3.14.4、Node v26.15.1、Ruby 3.3.8、Go 1.26.8、rustc 1.93.1、Zig 0.15.2。
- `run-qfree.mjs`：**12/12 跳逐字节匹配 OK + 第二圈一致 OK，退出码 0**；源码合计 59,131 B，与宿主机既有结果一致。

**踩坑与硬结论（影响 Dockerfile 配方）**：

| 问题 | 现象 | 结论 |
| --- | --- | --- |
| TypeScript 步 | Ubuntu 26.04 apt `nodejs` 是 22.22.1，`node file.ts` 不支持原生类型剥离 → `run failed: qfree_typescript` | Chrono 容器必须装 **Node 26.15.1**（tarball 覆盖 `/usr/local`） |
| Zig 版本 | 装 0.17.1 时 `std.posix.write` 不存在，Zig 步编译失败 | 模板锁定 **Zig 0.15.2**；apt 只有 `zig0.14`/`zig0.15` 系列，未见 0.17 |
| media-relay 依赖预检 | 在 Ubuntu 26.04 arm64 的 apt 源里查询：`php-cli` 候选 `2:8.5+99ubuntu1`、`valac` `0.56.18-7`、`mono-devel` `6.14.1+ds2-2` | **arm64 包都存在**，`mono-devel`/`valac` 缺失风险解除（装后已跑通验证，见 6.8） |

> 本次未改仓库代码、未写 `demo/media-relay/`；临时上下文可删，测试镜像 `chrono-relay-test` 可回收（基础 `ubuntu:26.04` 保留）。

### 6.8 Media Relay 实测记录（2026-12-20：Dockerfile 构建 + P1/P2/P3 全通过）

**已实现**：`demo/media-relay/` 全套（`Dockerfile`、`Dockerfile.dockerignore`、`env/packages.txt`、`env/provision.sh`、`media-relay.mjs`、`hops.mjs`、`run.mjs`、`probe.mjs`、`doctor.mjs`、`toolchain.json`、`README.md`）；目录草稿外新增 `hops.mjs`（单跳执行器，run / probe 共用）与 `probe.mjs`（P1 / P2 单介质探针）。

**构建**：`docker build -f demo/media-relay/Dockerfile -t media-relay .` → 镜像 1.56 GB（383 MB content），基础镜像固定 `ubuntu:26.04@sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd`；`Dockerfile.dockerignore` 生效后构建上下文只有约 2 MB（`.git`、`video/`、`site/`、`demo/chrono-relay/{steps,run}` 等被排除）。

**实测**（linux/arm64 容器；工具版本见 `demo/media-relay/toolchain.json`：node v22.22.1、gs 10.06.0、ruby 3.3.8、php 8.5.4、python3 3.14.4、xsltproc libxml 21502 / libxslt 10145、perl 5.40.1、valac 0.56.18、mono / mcs 6.14.1、npiet v1.3e with PNG support、Vlt.exe Velato 0.1）：

| 项 | 结果 |
| --- | --- |
| **P1 图片棒** | PHP 8.5.4 生成 27728×128 真彩 PNG（183,348 B；宽 = `strlen(05_wrap.py)*3+2`，高 128）→ `npiet` 执行，输出 = `05_wrap.py` 逐字节（9,242 B，sha256 `6c922322dbcb`）；php 1172 ms + npiet 125 ms，全部检查 OK |
| **P2 音频棒** | Vala 0.56.18 编译 67 ms + MIDI 写入 8 ms → `08_qr.mid` 569,186 B（format 0 / 1 track / division 480 / track 长度 569,164 = 7905×72+4）→ mono 6.14.1 下 `Vlt.exe /s` 81 ms 编译、`08_qr.exe` 22 ms 输出 = `01_gen.js` 逐字节（7,905 B，sha256 `b9d0bb03cf32`），全部检查 OK |
| **P3 8 棒环** | `run.mjs`：8/8 跳逐字节 OK + 第二圈一致（再打印 `02_qr.ps`，16,731 B，sha256 `75ed3aef0a71`）；`02_qr.pdf` = 单页 792×612 横版（9,857 B，sha256 `71558cf473a5`（gs 的 `/ID` 每次随机，重跑后哈希会变；2026-12-22 重跑值））；源码合计 80,908 B（01 `01_gen.js` 7,905 / 02 `02_qr.ps` 16,731 / 03 `03_wrap.rb` 10,657 / 04 `04_qr.php` 10,602 / 05 `05_wrap.py` 9,242 / 06 `06_qr.xslt` 8,720 / 07 `07_wrap.pl` 8,541 / 08 `08_qr.vala` 8,510） |

**踩坑与硬结论（已写进 Dockerfile / provision / 生成器）**：

| 问题 | 现象 | 结论 |
| --- | --- | --- |
| `Dockerfile.dockerignore` 只在 BuildKit 生效 | `docker build` 走 legacy builder 时会**完全忽略** `Dockerfile.dockerignore`：大上下文（`.git`、`video/`、生成物等）会全部进镜像 | 构建机需有 BuildKit / buildx（Docker Desktop、Linux CI 默认提供）；`Dockerfile.dockerignore` 同时排除 `.git`、`._*`、`/video`、`/site`、已生成的 `steps/` / `run/` |
| `vendor/Makefile` 目标名 | `make -C vendor local/bin/npiet` 报 `No rule to make target` | Makefile 里目标是绝对路径 `$(LOCAL)/bin/...`，改传 `"$PWD/vendor/local/bin/npiet"` `"$PWD/vendor/local/bin/Vlt.exe"` |
| npiet 默认 make 的额外依赖 | 只装 `libpng-dev` 时编译 `npiet-foogol` 缺 `gd.h`；补 `libgd-dev` 后又缺 `groff`（生成 `npiet.1.html`） | `packages.txt` 同时装 `libpng-dev`、`libgd-dev`、`groff`（与原版根 Dockerfile 的 libgd-dev / libpng-dev / groff 一致） |
| apt 层缓存 | `COPY . /work` 在 `RUN provision` 前，改代码会重装全部 apt 包（5 分钟级） | Dockerfile 把 `COPY packages.txt` + apt install 单独放前面缓存，构建末尾跑 `provision.sh --no-apt`；2026-12-21 起进一步改为只 COPY 工具链输入与 demo 源、不再整 repo（见 6.10） |
| XSLT CDATA 与生成器源码 | 生成器源码经 Vala → Perl 落入 XSLT 的 CDATA；若源码里出现字面 CDATA 结束标记会提前闭合 | `xsltW` 在源码里把它拆成 `']]' + '>'`，生成器构建时自检整段源码不含该三连字符 |
| Node 版本 | Ubuntu 26.04 apt `nodejs` 22.22.1 | 本环只跑纯 ESM，不需要 Chrono 那样覆盖 Node 26 |

### 6.9 视频 04 实测记录（2026-12-20 修订版三：`video/media-relay/` 分镜、配乐、混音与成片 134 s；打印页停留 + 不预告后续）

**修订要点（三）**：C3 第 02 棒 gs 打印页停留 55.0–61.7 s（`img` 60.2→61.7、`zoom` 61.3→62.5、`labels` 63.6→64.4、`decode` 66.2→66.5、`cmd` 69.2→69.5，`out` 72.0 / `tail` 76.5 不变；PDF 页由 4.9 s 拉长到约 6.4 s）；字幕 12–15 随新时间点顺延（#12 55.0–60.6、#13 61.7–65.4、#14 65.6–69.9、#15 70.1–74.9）；C6 不再预告后续（`tease` 改名 `closing`，胶囊改「先停在这里 · 8 棒实测闭环」，字幕 #28 改为「这一期先做到这里：8 棒真执行、真打印、逐字节相等，闭环已跑通。」）；C4 卡片「下一步：」改「接下来：」；`music.mjs` 的 C3 提示音与 C6 closing 段落随新 cue 重排，重出 BGM 与混音并重渲染成片（demo 数据、PDF/PNG/MIDI 未变）。

**修订要点（二）**：`02_qr.ps` 改为可打印的横版浅色单页；`demo/media-relay` 全链路重跑并重新裁剪 `run-snapshot.json`——8 棒源码、PNG、MIDI 全部重算（生成器 7,905 B / 合计 80,908 B / PNG 27728×128 / MIDI 569,186 B / 71,145 音符）；C3 第 02 棒由「源码双卡」改为「左卡两个 device 命令/结果 + 右侧整张 `02_qr.pdf` 页图（725×560，含红色 `PRINTED BY gs` 印章）」；字幕与画面数字全部按实测更新；音轨与时间轴未变（MIDI 慢放 WAV、配乐、混音 SHA 不变），仅重渲染画面。

**修订要点（一）**：总时长 140 s → 134 s；C4 80–112 s → 80–106 s、C5 106–122 s、C6 122–134 s；MIDI 窗口由 10 s（94–104 s、960 音符/秒）改为 6.5 s（92.0–98.5 s，开头 8 字符 72 音的慢放重排、柔和音色）；28 条字幕全部重新对位；画面文字去掉不进主线与设计取舍类内容（Makefile / SVG / MEI / 实时音频合成 / AWK 扩展棒 / Q-free / 无共享表 / 7 层包装 / 不改 QR.rb 等），结尾预告改为泛化表述（修订版三起不再预告后续）。

**新增文件**：`video/media-relay/` 下 `timeline.mjs`（134 s / 7 章 / 28 字幕共用时间轴与 CUES；`MIDI_PLAY=6.5`、`MIDI_WINDOW={a:92.0,b:98.5}`、`MIDI_SLOW={chars:8,noteDt:0.075,groupGap:0.10}`）、`trim-snapshot.mjs`（`demo/media-relay/run/report.json` → `run-snapshot.json`）、`midi-render.mjs`（解析 `08_qr.mid` 全量 71,145 音符 + 开头 8 字符慢放重排 → WAV + RMS 报告）、`mix-audio.mjs`（慢放 MIDI 混入配乐）、`extract-data.mjs`（断言 → `data.js` + SRT）、`index.html`（单文件 Canvas 分镜）、`music.mjs`（134 s 程序化配乐）、`render.mjs`（Chromium/Chrome CDP → ffmpeg）、`script.md`（分镜脚本与交付说明）、`run-snapshot.json`（裁剪快照）；`data.js`（413,012 B）与 `out/` 被 gitignore。

**数据校验**（`extract-data.mjs` 退出码 0）：

`OK media-relay: 8 hops, generator=7905B, total=80908B, source 7905-16731B, png=27728x128 (183348B, 9242 columns verified), pdf=9857B (1 page 792x612), midi=569186B / 71145 notes / 74.10938s (slow: 8 chars, 72 notes, 6.5s), chapters=7, subs=28`

- 8 棒 bytes / sha256 与 `buildMediaRelayGenerator()` 逐项核对；第二圈一致；生成器 7,905 B、合计 80,908 B。
- PNG 逐列核对 9,242 列高度等于 `05_wrap.py` 字节；前 11 列 `i=105 m=109 p=112 o=111 r=114 t=116 ␣=32 s=115 y=121 s=115 \n=10`。
- PDF 核对单页、MediaBox 792×612、9,857 B 与 sha256，并用宿主 `gs` 栅格化为 1760×1360 页图嵌入 `data.js`。
- MIDI 全量核对 71,145 个 note-on、每字符 9 音音高公式、960 音符/秒；慢放重排核对 8 字符（`f=(dump)`）72 音符、`noteDt=0.075 s`、`groupGap=0.10 s`、`groupSpan=0.775 s`、`duration=6.5 s`、峰值 0.42；195 帧 RMS 供画面波形（`rmsDb` -70..-17.8）。
- `src/code-gen.rb` 4 个介质类行号（PostScript 141 / PHP_Piet 166 / XSLT 1458 / Vala_Velato 1571）逐一断言。

**素材硬要求（5.1）**：

| 素材 | 画面 | 声音 |
| --- | --- | --- |
| PostScript 打印页 | C3 55.0–60.2 s：左卡列 `gs -dNODISPLAY -q 02_qr.ps` 与 `gs -sDEVICE=pdfwrite 02_qr.ps -o 02_qr.pdf` 的命令/结果胶囊；右侧整张展示 `02_qr.pdf` 栅格化页图（1760×1360 → 725×560），`02_qr.ps` 标题、8 棒环、`PRINTED BY gs` 红框印章与整份 payload 排版可辨 | 无需声音 |
| Piet PNG | C0 整图细条（0.25 s 起）+ 放大 480×128 → 1440×384（3× 最近邻，3.3 s 起）；C3 再次整图（60.2 s）+ 放大（61.3 s）+ 前 11 列字节映射（63.6 s 起）；终端 `npiet 04_qr.png` 输出 `05_wrap.py` | 无需声音 |
| MIDI | 钢琴卷轴（12 音高 × 6.5 s 全曲、8 个字符分组底纹、已播音符点亮 + 粉色播放头）、8 个字符格（字形 + `#i` + 9 根音高条）、当前字符 9 音高柱状图、195 帧逐帧 RMS 波形与 `RMS xx.x dBFS` 读数；90.5 s 预卷、92.0–98.5 s 播放 | `midi-render.mjs` 合成 48 kHz 立体声 WAV（6.5 s，峰值 0.42，整体 RMS -21.65 dBFS；bell 音色 + 微失谐/颤音 + spread + 短 Schroeder 混响）；`mix-audio.mjs` 将其放入 92.000–98.500 s：MIDI -21.5 dBFS、BGM -69.6 dBFS、混合 -21.5 dBFS（高出 BGM 48.1 dB），窗内 6/6 个 1 秒块 > -40 dBFS，合成峰值 0.426 |

**成片校验**（脚本与 ffmpeg 测量，未经人耳试听）：

- `ffprobe`（2026-12-22 重新导出）：134.000000 s、21,972,812 B、总码率 1,311,809 bps；H.264 1920×1080 30 fps 4,020 帧（1,110,911 bps）；AAC 48 kHz 立体声 191,994 bps（6,283 帧）；SHA-256 `c58f3ac5187166935a94f2306059084d47fb8d031a1abefaf36256200e451dfa`。2026-12-20 旧导出为 22,370,183 B / 总码率 1,335,533 bps / 视频 1,134,655 bps / SHA-256 `e7d81057c476…`。
- `ffmpeg -v error -i out/media-relay-16x9.mp4 -f null -` 全片解码无错误（退出码 0）。
- 全片 `ebur128=peak=true`：-24.1 LUFS、LRA 5.0 LU、真峰值 -7.5 dBFS；分段 `volumedetect` 平均 / 峰值：0–10 s -25.5 / -7.5 dB，50–60 s -26.8 / -8.2 dB，55–65 s -27.5 / -13.9 dB，80–90 s -25.9 / -9.7 dB，92–98.5 s -20.6 / -7.5 dB（MIDI 慢放窗），99–104 s -27.0 / -15.7 dB，106–116 s -25.9 / -9.6 dB，124–134 s -26.3 / -11.6 dB。
- 静帧抽检（`out/check/`）：C0（05.2 / 15.5 s）、C2（40.0 s）、C3（52.8 / 56.5 / 58.0 / 61.0 / 62.2 / 63.5 / 70.5 s；确认 61.0 s 仍在展示 `02_qr.pdf` 页图）、C4（88.0 / 90.0 / 92.8 s）、C5（108.5 / 119.0 s）、C6（128.6 / 131.0 s）以及成片抽帧（61.0 / 131.0 s）全部无重叠、无截断；C3 打印页停留拉长、C6 结尾胶囊与字幕已改为「先停在这里」，画面与字幕时间一致。
- 配乐 `out/media-relay-bgm.wav` 134.000 s（25,728,044 B，SHA-256 `cad3cf45c90fc074090f65d46f97a68ea842893000b871576525208f98e70743`），92–98.5 s 留空（-69.6 dBFS）；混音 `out/media-relay-soundtrack.wav` 134.000 s（25,728,044 B，SHA-256 `1186af2cdcc50a2767080917ece34e32d2ce7bfada3f7feadc95599c33b24f8f`）；MIDI 慢放 `out/08_qr-midi.wav` 6.5 s（1,248,044 B，SHA-256 `3db9d370039d58fdbb3a145db2e43bfc73337e7b811ca0705f74af88142e6430`，未变）。
- **2026-12-22 重新导出**（Windows 宿主 + `wslc`）：`wslc run --rm -v "D:\exp\quine-relay:/work" media-relay:local node demo/media-relay/run.mjs` 重跑 8 棒（8/8 OK + 第二圈 OK；PNG 与 MIDI 的 sha256 与快照一致，`02_qr.pdf` 9,857 B 但 gs 10.08.1 的 `/ID` 随机导致 PDF sha256 变为 `71558cf473a5…`，`run-snapshot.json` 的 `media.pdf.sha256` 已同步）；宿主重跑 `midi-render.mjs` / `music.mjs` / `mix-audio.mjs` / `extract-data.mjs` 全部通过，配乐、混音、MIDI 慢放 WAV 的 SHA-256 与上表完全一致；`render.mjs --music video/media-relay/out/media-relay-soundtrack.wav` → `DONE frames=4020 in 203.8s`，无 `PAGE ERRORS`。新成片：134.000000 s、21,972,812 B、总码率 1,311,809 bps、H.264 1920×1080 30 fps 4,020 帧（1,110,911 bps）+ AAC 48 kHz 立体声 191,994 bps（6,283 帧）、SHA-256 `c58f3ac5187166935a94f2306059084d47fb8d031a1abefaf36256200e451dfa`；`ebur128` -24.1 LUFS、LRA 5.0 LU、真峰值 -7.5 dBFS；`ffmpeg -v error -f null -` 退出码 0。
- 成片、配乐、MIDI WAV、`data.js`、静帧均在 gitignore 范围；已发布到 B 站（`https://www.bilibili.com/video/BV1LuUyzREBM/`），站点已填 `videoUrl` / `embedUrl` 并上站分镜（`video/media-relay/fixtures/` 入库 5 个文件，sha256 记在 `run-snapshot.json`；`extract-data.mjs` 不依赖 `demo/media-relay/run/` 与 `gs`），未打标签。

### 6.10 Windows 无 Docker Desktop：wslc 实测记录（2026-12-20）

**环境**：Windows x64（win32 10.0.26300）、`wslc 3.1.0.0`（`C:\Program Files\WSL\wslc.exe`）、无 docker / podman / nerdctl；`wslc run` 启动 Linux 容器（本机为 linux/amd64，容器内工具为 `x86_64-linux-gnu`）。`wslc` 常用命令与 docker 同名（`build` / `run` / `pull` / `images` / `cp` 等，见 `wslc --help`）。

**镜像源**：本机直连 `registry-1.docker.io`（以及 `docker.xuanyuan.me`）超时，`docker.m.daocloud.io` 可达。`wslc pull docker.m.daocloud.io/library/ubuntu:26.04` 拉到的镜像 digest 与 Dockerfile 固定值一致：`sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd`。Dockerfile 增加 `ARG BASE_IMAGE=ubuntu:26.04@sha256:a841…`，构建时用 `--build-arg BASE_IMAGE=docker.m.daocloud.io/library/ubuntu:26.04@sha256:a841…` 指向同一 tag + digest 的镜像源；默认值仍是官方固定镜像，不影响 Docker Desktop / Colima / CI。

**Windows CRLF 踩坑（均已修掉并写入 Dockerfile / `.gitattributes`）**：

| 现象 | 原因 | 修复 |
| --- | --- | --- |
| `apt-get install` 对所有包报 `Unable to locate package` | Windows `core.autocrlf=true` 检出 `env/packages.txt` 为 CRLF，`xargs` 把 `\r` 带进包名 | Dockerfile 用 `tr -d '\r'` 转成 LF 再 `xargs apt-get install` |
| `provision.sh`、`vendor/Makefile` 同为 CRLF | Windows 检出 | Dockerfile 在 provision 前用 `sed -i 's/\r$//'` 归一化 `env/provision.sh`、`demo/media-relay/*.mjs`、`demo/media-relay/*.json`、`vendor/Makefile` |
| 容器内跑 `probe.mjs` / `run.mjs` 报 `Error: non-ASCII byte in generator source: "\r"`（`media-relay.mjs:225`） | `run.mjs` 重读 `media-relay.mjs` 生成器源码做字节校验，CRLF 导致失败 | 同上，镜像内 `.mjs` / `.json` 已是 LF |
| 下次检出仍可能带回 CRLF | 仓库根 `.gitattributes` 只有 `linguist-*` 规则 | 新增 `demo/media-relay/.gitattributes`：`* text=auto eol=lf`（未改根 `.gitattributes`） |

**验证（直接用修改后的 Dockerfile 从当前 CRLF 工作区构建，容器内不再做任何 `sed`）**：

- 构建：`wslc build -f demo/media-relay/Dockerfile --build-arg BASE_IMAGE=docker.m.daocloud.io/library/ubuntu:26.04@sha256:a841… -t media-relay .` → 成功，镜像约 1.33 GB；构建日志 `[1/6] FROM docker.m.daocloud.io/...` 确认 `BASE_IMAGE` 生效，`provision.sh` 输出 `npiet v1.3e (with GD support, without GIF support, with PNG support)`。
- `wslc run --rm media-relay node demo/media-relay/doctor.mjs`：全部工具 ok（node v22.22.1、gs 10.06.0、ruby 3.3.8、php 8.5.4、python 3.14.4、xsltproc libxml 21502 / libxslt 10145 / libexslt 825、perl 5.40.1、valac 0.56.18、mono / mcs 6.14.1、npiet v1.3e、Vlt.exe）。
- `wslc run --rm media-relay node demo/media-relay/probe.mjs all`：P1 / P2 均 OK（P1：PNG 27728×128 / 183,348 B，输出 9,242 B sha256 `6c922322dbcb`；P2：MIDI 569,186 B / trackBytes 569,164，输出 7,905 B sha256 `b9d0bb03cf32`）。
- `wslc run --rm media-relay node demo/media-relay/run.mjs`：8/8 跳逐字节 + 第二圈 OK，`demo/media-relay/run/report.json` 为 `ok=true`；8 棒 sha256 前 12 位与 6.8 完全一致（`75ed3aef0a71`、`072de0acbdd8`、`9f237a0551e6`、`6c922322dbcb`、`926b6606fc21`、`9ac6269a32c3`、`346c7288b50a`、`b9d0bb03cf32`），源码合计 80,908 B；PDF 1 页 792×612、PNG 27728×128、MIDI format 0 / 1 track / division 480 校验均 OK。

**与 Docker BuildKit 的差异（诚实标注）**：`wslc build` 支持 `-f` 与 `--build-arg`，但**不读取** `demo/media-relay/Dockerfile.dockerignore`（`wslc build --help` 无忽略文件选项），构建上下文仍会带上整仓库；`Dockerfile.dockerignore` 仍为 Docker / Colima / Linux CI 的 BuildKit 构建保留。早期版本用 `COPY . /work` 时镜像内 `/work` 为 246 MB、包含整仓库；2026-12-21 已改为只 COPY 工具链输入与 demo 源（见下）。

**2026-12-21 修订：选择性 COPY + 挂载 repo 热运行**

- `Dockerfile` 不再 `COPY . /work`：只把 `vendor/Makefile`、`vendor/npiet-1.3e.tar.gz`、`vendor/Velato_0_1.zip` 与 `demo/media-relay/env` 放到 `/opt/media-relay` 构建工具链（`npiet` / `Vlt.exe` 在 `/opt/media-relay/vendor/local/bin`），再只把 `demo/media-relay/*.mjs` 与 `toolchain.json` 烘焙到 `/work/demo/media-relay`。镜像内 `/work` 仅 72 KB、`/opt/media-relay` 908 KB（镜像总大小约 1.08 GB，apt 包占大头），不再包含 `.git`、`video/`、`site/`、`src/`、`plans/`。
- `hops.mjs` 的 `vendorBin` 优先 `<repo>/vendor/local/bin`，不存在时回退 `/opt/media-relay/vendor/local/bin`（也可用环境变量 `MEDIA_RELAY_VENDOR_BIN` 覆盖）；`doctor.mjs` 显示实际路径（容器内为 `/opt/media-relay/vendor/local/bin/Vlt.exe`）。
- 挂载运行实测（Windows x64 + `wslc`，镜像 `media-relay:local`）：
  - 挂整个 repo：`wslc run --rm -v "D:\exp\quine-relay:/work" media-relay:local sh -c "node demo/media-relay/doctor.mjs && node demo/media-relay/probe.mjs all && node demo/media-relay/run.mjs"` → 三项全部通过，8/8 + 第二圈 OK，源码合计 80,908 B；`steps/` 与 `run/` 写回宿主被 `.gitignore` 忽略的 `demo/media-relay/` 目录。
  - 只挂 demo 目录（`-v "D:\exp\quine-relay\demo\media-relay:/work/demo/media-relay"`）同样通过。
  - 默认不挂载、使用镜像烘焙的 demo 源同样通过。
- 挂载方式下，宿主 `.mjs` / `.json` 必须是 LF（CRLF 仍会触发 `non-ASCII byte in generator source: "\r"`）；`demo/media-relay/.gitattributes` 约束新检出为 LF，本机工作区已归一化为 LF。

> 结论：`wslc` 可作为 Windows 上不装 Docker Desktop 的 L2 容器运行时，配方仍是唯一的 `demo/media-relay/Dockerfile`；只需可访问的镜像源（`BASE_IMAGE` 构建参数）与 LF 归一化（`.gitattributes` + Dockerfile 内 `tr` / `sed`）。linux/arm64（6.8）与 linux/amd64（本节）两套容器实测的业务输出一致；2026-12-21 修订后默认、挂整 repo、只挂 demo 三种方式输出同样一致。

## 7. 原型验证顺序

| 步骤 | 验证内容 | 新增安装 | 状态 |
| --- | --- | --- | --- |
| P0 | 包装器字符串验证：PostScript / XSLT / Makefile 已在临时目录用已有命令验证（含括号、反斜杠、引号、`$`、`%`、多行，逐字节一致）；Ruby / Python / Perl 包装器同 Chrono-Relay 已验证做法 | 无 | **已完成**（并进入 `media-relay.mjs` 实际实现；PS 转义 `(` `)`、XSLT 单行模板带 `<?xml-stylesheet?>`） |
| P1 | 图片棒：PHP 生成 128 行 PNG → `npiet` 执行；含 PNG 合法性与图宽检查 | `php-cli`、`npiet`（`vendor/npiet-1.3e.tar.gz` 构建） | **已通过**（容器内 `probe.mjs p1`：27728×128、183,348 B、输出 9,242 B 逐字节一致） |
| P2 | 音频棒：Vala → MIDI 生成器 → `Vlt.exe` 编译运行 | `valac`、`mono`、`vendor/local/bin/Vlt.exe`（解压 `Velato_0_1.zip`） | **已通过**（容器内 `probe.mjs p2`：`08_qr.mid` 569,186 B、track 569,164、输出 7,905 B 逐字节一致） |
| P3 | 合成 8 棒环 `run.mjs`：8 跳逐字节 + 第二圈一致；写 `run/report.json` | 同上 | **已通过**（容器内 `run.mjs`：8/8 + lap2 OK，`ok=true`） |
| P4 | 视频分镜：`video/media-relay/`（Piet PNG 冷开场 + 两段实测；**图片整图/放大展示 + PostScript 打印页 + MIDI 渲染并真的出声**，见 5.1） | 无（沿用既有渲染链；MIDI→WAV 用仓库内 `midi-render.mjs`） | **已完成**（视频 04 修订版三：134 s / 7 章 / 28 字幕；成片 4,020 帧 + AAC 48 kHz；C3 展示 `02_qr.pdf` 浅色横版单页并多停 1.5 s；MIDI 慢放重排 92.0–98.5 s 混入，窗内 -21.5 dBFS；结尾不预告后续；见 6.9） |

## 8. 保留备查 / 本期不采用

- **实时音频合成候选（本期不采用）**：ChucK（brew 1.5.5.9，GPL-2.0-or-later；原版 `src/code-gen-pool.rb:126` 排除）、SuperCollider（cask 3.14.1，GPL-3.0）、Csound（brew 7.0.0，LGPL-2.1-or-later）、Strudel（GitHub `tidalcycles/strudel` 已 archived 并迁到 Codeberg `uzu/strudel`，AGPL-3.0）、Sonic Pi、Glicol（MIT）、Faust。原因：不做实时合成；音频已有 MIDI / Velato 足够。
- **MEI（`music-encoding/music-encoding`，默认分支 `develop`，ECL-2.0）**：是 MEI schema 与 guidelines 开发仓库，**不是渲染器也不是合成器**，不能单独当一棒。以后若想加，最稳接法是「MEI 乐谱文档内嵌下一棒源码 → `xsltproc` 抽取 → 文本」（零新装；`xmllint --relaxng` 可校验文档）；MEI → Verovio → MIDI → Velato 风险高；MEI → Verovio → SVG 只作乐谱展示层。**本期不进主环**。
- **其他展示层候选**：二维码 PNG（`zbarimg` 可用、`qrencode` 未装）、SVG 海报（XSLT 附带）、LaTeX → PDF（只作人读文档），均不当独立语言棒。
- **方案对比（说明为什么选 8 棒）**：

| 方案 | 环 | 覆盖介质 | 新增依赖 | 定位 |
| --- | --- | --- | --- | --- |
| M-I 花插 10 棒 | 原 10 棒（含 AWK、Makefile） | 五类 | php-cli、npiet、valac、mono | 备选扩展（不采用为主线） |
| **M-II 花插 8 棒（现行主线）** | 文本 JS → 文档 PS → 文本 Ruby → 图片 Piet → 文本 Python → 文档 XSLT → 文本 Perl → 音频 MIDI → 文本 JS | 全部四类已有介质 | php-cli、npiet、valac、mono | **主案 · 视频 04 主线** |
| M-III 零新装 4 棒 | 文本 JS → 文档 PS → 文本 Ruby → 文档 Makefile → 文本 JS | 只有文档 | 无 | 框架验证兜底 |

## 9. 决策记录（已定，无待拍板）

1. 主线 = 花插 8 棒环；AWK / Makefile 不进主线（只作可选扩展棒）。
2. 视频切入 = Piet PNG 冷开场；实测闭环起点 = `01_gen.js`。
3. 不做实时音频合成；MEI 不进本期主环。
4. 开发环境 = **Dockerfile 唯一配方**，三端同一命令：macOS 用 **Colima**（`brew install colima docker`，Lima 底座）、Windows 用 **Docker Desktop（WSL2 Linux 容器）或 `wslc`**、Linux CI 直接跑；直接 Lima / UTM 兜底，Podman / Nix 不采用（对比与 Windows LF/ `.dockerignore` 细节见 6.5）。
5. 视频素材硬要求 = 图片整图/放大展示；MIDI 音符渲染 + **成片里真的出声**（仓库内 `midi-render.mjs` 解析 `08_qr.mid` 合成 WAV 混入，备选 `timidity` / `fluid-synth`）。
6. 环境已落地（2026-12-20）：Dockerfile 唯一配方跑通 P1–P3；Windows 无 Docker Desktop 的 `wslc 3.1.0.0` 路线也已跑通 P1–P3（6.10）；P4 视频 04《换介质接力 · Media Relay》分镜已完成并导出成片（修订版三 134 s，通过校验，已发布到 B 站 BV1LuUyzREBM，见 6.9）。
7. 视频 04 结尾不再预告后续（不把「引入更多介质」当钩子）；本期先停在 8 棒实测闭环，后续方向另行决定。

> 已定：AWK / Makefile **不进主线**，只保留为文档里的「可选扩展棒」；8 棒环、Piet PNG 冷开场、不做实时合成均不再议。
