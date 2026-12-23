# Chrono-Relay（视频 03 · 130 秒）— HTML 分镜脚本与交付说明

对应规划：`plans/chrono-relay-demo.md`；对应实现：`demo/chrono-relay/`（**唯一实现为 Q-free 年代环**，无共享表；A 共享表 Q / C 纯字面嵌套 / D 原版 `QR.rb` / E 自读文件只作为方案对比表内容出现在文档与分镜中，不进入实际实现和视频后续画面）。**基准代码库：`boltomli/quine-relay` 的 `plan/videos-and-remix` 分支**（上游 `mame/quine-relay`，MIT License）。本目录是视频分镜产物，不改 `QR.rb`、`Makefile`、`src/` 等仓库生成物；早期 5 语言原型、旧 `demo/qfree-ring/` 与共享表 Q 实现脚本已清理/移除。

**本版说明**：按最新反馈修订——把**插入语言**（视频 02+《在自打印里插进一种语言》）作为本期具体实现的前导，放进方案对比之前（C2 前导 17–40 s、C3 方案对比 40–61 s）；整体时长控制在 **130 秒（2:10，不足 3 分钟）**、7 章 26 条字幕，卡片与表格节奏加快；随后进入唯一的 Q-free 实现（JS `f.toString()` 自打印生成器 + 11 层字面包装）；开篇直接入题、结尾保留多媒体预告（含声音类载体 MIDI）；C/C++ 用 `gcc`/`g++`，「运行时」改称「执行命令」/「工具」；成片带程序化配乐（AAC 立体声）。成片已导出到 `out/chrono-relay-16x9.mp4`（未入库，未发布）。

## 1. 本版规格

| 项 | 值 |
| --- | --- |
| 分镜 | `index.html`（单文件 HTML + Canvas 2D，1920×1080 逻辑画布，确定性渲染 `render(t)`） |
| 时长 / 画幅 / 帧率 | 130.000 s（3,900 帧）· 1920×1080 · 30 fps |
| 章节 | 7 章（C0 引子 0–6 / C1 年代轴 6–17 / C2 前导 · 插入语言 17–40 / C3 方案对比 40–61 / C4 闭环机制 61–87 / C5 实测 12/12 87–110 / C6 收尾 110–130） |
| 字幕 | 烧录画面内两行中文字幕 26 条；另生成 `out/chrono-relay.srt`（26 条，3,261 B）供后期对位 |
| 数据 | `extract-data.mjs` 读取 `run-snapshot.json` 并动态 import `demo/chrono-relay/langs.mjs`、`qfree.mjs` 复算生成器校验，同时断言 `QR.rb` 为 13,664 B、`src/code-gen.rb` 含 91 个 `CodeGen` 子类、Q-free 合计 59,131 B，生成 `data.js`（`window.CR`，12,711 B，含 `lead` 前导事实与 `schemes` 对比表）与 SRT；`data.js` / `out/` 被 gitignore |
| 预览 | 打开 `index.html` 直接实时播放：空格暂停/播放，左右方向键逐帧，底部进度条拖动；`?export=1` 为确定性导出模式 |
| 渲染脚本 | `render.mjs`：Chromium/Chrome/Edge（CDP）逐帧取图 → ffmpeg H.264 MP4；`--music <wav>` 同时封装 AAC 音轨；`--stills` 抽 PNG 静帧到 `out/check/` |
| 配乐 | `out/chrono-relay-bgm.wav`：130.000 s · 48 kHz · 16-bit 立体声 · 24,960,044 B，SHA-256 `f8e85240a29a21740a42d4dc091d8195e61dda196838b018964dbdf3e524f6f9`；由 `music.mjs` 纯程序化合成（振荡器 + 噪声 + Schroeder 混响），确定性、无外部素材 |
| 成片 | `out/chrono-relay-16x9.mp4`：130.000 s · 1920×1080 · 30 fps · 3,900 帧 · H.264 + AAC 192 kbps / 48 kHz / 立体声 · 17,391,234 B · SHA-256 `e8cb664fcd010a55bafc1d1d8be4b792f54745823cb9174cd31eef23d503c77f`（未入库，未发布） |
| 数据快照裁剪 | `trim-snapshot.mjs`：把 `demo/chrono-relay/run/qfree/report-qfree.json` 裁剪为 committed `run-snapshot.json` |

## 2. 前导：视频 02+《在自打印里插进一种语言》（C2，17–40 s）

前导对应 `video/insert-language/`（228 秒 / 5 章，视频 02 原版机制版）。它只读仓库原版 `QR.rb` 与 `src/`，片中未运行 128 步；视频 03 的 C2 把它的核心事实压成一张卡，作为本期「具体实现」的对照前导：

| 事实 | 值 | 来源 |
| --- | --- | --- |
| 原版文件 | `QR.rb` 13,664 B · 61 行 × 223 列 · 128 棒首尾相接 | `QR.rb`（`extract-data.mjs` 按字节断言 13,664 B） |
| 模板与折叠 | 91 个 `CodeGen` 子类、90 段带 `PREV` 洞的模板；`inject` 从自引用种子 `"eval$s=%q(#$s)"` 由内向外折叠 | `src/code-gen.rb`（`extract-data.mjs` 断言 91 个 `class X < CodeGen`）、`src/QR.rb.gen.rb` |
| 三道压缩 | `ABBREV`（12 项缩写）、Re-Pair（`rp`）、`uroboros.txt` 挖洞；最大中间程序 4.69 MB（`QR.ook` 4,694,210 B）压回 13,664 B | `src/QR.rb.gen.rb`、`video/nested-dolls/spoiler-tree.json` |
| 插入一种语言（四步） | ① 写一个 `class X < CodeGen`，模板里留 `PREV` 洞 → ② 放进 `GenSteps`，`inject` 多折叠一层（90 → 91 段）→ ③ 过 `check` 钩子，重算三道压缩写回新 `QR.rb` → ④ 128 棒变 129 棒首尾相接，最后一棒仍打印回 `QR.rb` | `video/insert-language/script.md` · `src/code-gen.rb` |
| 与本期的关系 | 视频 02+ 只改「多一棒」（顺序不变）；视频 03 改的是「顺序 + 实现」：12 种语言按首次出现年份排环，唯一实现换成 Q-free | 片中桥接句（35.1 s 起） |

C2 画面：左侧卡 `QR.rb` 事实 + 压缩条「4.69 MB → 13,664 B 嵌套 → 蛇身」；右侧卡「插入一种语言：四步，128 棒变 129 棒仍闭合」四步逐条出现；底部桥接句「前导只改『多一棒』；这期改『顺序 + 实现』→ 进入方案对比」。

## 3. 实现方案对比（A–E，文档与分镜对比表；不进实际实现）

| 方案 | 做法 | 规模 / 代价 | 闭环 | 定位 |
| --- | --- | --- | --- | --- |
| **A 共享表 Q** | 12 棒共用一张 hex 模板表 Q，按索引取下一棒模板 | 12 棒源码合计 111,826 B + 共享表 8,947 B | 12/12 闭合（历史实测） | 历史对照；demo 中已移除，只在对比表出现 |
| **B Q-free** | JS `f.toString()` 自打印生成器 + 11 层字面包装器 | 源码 59,131 B（3,243–6,961 B/棒） | 12/12 + 第二圈一致 | **唯一实际实现 · 视频主线** |
| **C 纯字面嵌套** | 每层把下一棒源码原样包进字符串，没有自打印端点 | 外层严格大于内层 | 无法闭环（最内层要包含自己，与严格递减矛盾） | 仅对比表 |
| **D 原版 `QR.rb`** | CodeGen / `PREV` 洞 + `inject` + 自引用种子 + 压缩 | 128 棒 13,664 B（ABBREV / Re-Pair / `uroboros.txt`） | 128 棒闭合 | 前导原版（源码阅读，片中未运行） |
| **E 自读源文件** | 执行时打开自己的源文件原样输出 | 依赖外部文件 | 非 quine | 排除 |

对比表在片中对应 **C3 方案对比（40–61 s）** 整章：五行逐条出现，B 行高亮，底部注记「A / C / E 只在对比表出现；B 是本期唯一实现；D 是前导原版（源码阅读，未运行）」。C4 之后只演示 Q-free。

## 4. 数据校验（`extract-data.mjs`）

- 12 种语言与 `demo/chrono-relay/langs.mjs` 的 `RING` 逐项一致（key / name / year / tool）。
- 执行序列必须等于 `QFREE_ORDER` 轮转到 JavaScript 起点（`JavaScript → Ruby → Go → Rust → TypeScript → Zig → C → AWK → C++ → Perl 5 → Bash → Python 3`）。
- `run-snapshot.json` 的 Q-free 12 跳全部 `match`，`tool` 与 `RING` 一致，目标文件名与下一棒一致，输出字节与下一棒源文件字节一致；第二圈 `lap2.match === true`。
- 生成器字节数（3,243 B）与 `buildQfreeGenerator()` 一致；12 棒源码合计 59,131 B 自洽；`QR.rb` 实测 13,664 B、`src/code-gen.rb` 实测 91 个 `CodeGen` 子类（`templates = 91 - 1 = 90`）。
- `D.chapters.length === 7`、`D.subs.length === 26`、`D.duration === 130`。
- 前导中的最大中间程序 4.69 MB（4,694,210 B）与 128 → 129 棒来自 `video/insert-language/` 的源码阅读记录，写入 `D.lead` 常量，不在本片重新运行原版；任一条断言失败，脚本以非零退出码结束，站点构建随之中止。

## 5. 章节与分镜

| 章 | 时间 (s) | 标题 / kicker | 画面内容 |
| --- | --- | --- | --- |
| C0 | 0–6 | `QUINE RELAY · REMIX 01` / **Chrono-Relay** / 按年代排列的 12 语言闭环 | 背景 12 节点年轮依次点亮；标题与副题砸入（0.18 s 起）；三胶囊「12 种语言」「1972 → 2016」「12 跳逐字节」（0.55–0.84 s 起）；脚注「Q-free · 自打印生成器 · 每一跳逐字节校验」（1.4–1.9 s） |
| C1 | 6–17 | `01 / 年代轴` / 12 种语言，按首次出现年份排成一圈 | 1972–2016 横向年代轴（6.2–6.8 s 出轴）；12 张语言卡按发布顺序交错落在轴两侧（6.5 / 7.2 / 7.9 / 9.0 / 9.7 / 10.4 / 11.4 / 12.1 / 12.8 / 13.5 / 14.5 / 15.3 s：1972 C → 1977 AWK → 1985 C++ → 1987 Perl 5 → 1989 Bash → 1991 Python 3 → 1995 JavaScript → 1995 Ruby → 2009 Go → 2010 Rust → 2012 TypeScript → 2016 Zig），卡片含年份、语言名、执行命令；16.1–16.6 s「1972 → 2016 · 12 种语言」胶囊 |
| C2 | 17–40 | `02 / 前导` / **先看原版：在自打印里插进一种语言** | 顶部胶囊「视频 02+ 前导 · 原版机制版 · QR.rb · 13,664 B · 128 棒」；左卡 `QR.rb` 13,664 B / 61 行 × 223 列 / 128 棒 / 91 个 CodeGen 子类 · 90 段 PREV 洞模板 / inject + 自引用种子 / ABBREV·Re-Pair·uroboros.txt 三道压缩（17.75–18.35 s 逐条）；21.75 s 压缩条「4.69 MB → 13,664 B 嵌套 → 蛇身」；右卡「插入一种语言：四步，128 棒变 129 棒仍闭合」四步卡（25.9 / 26.75 / 27.6 / 28.45 s 逐条）；35.1–35.6 s 桥接句「前导只改『多一棒』；这期改『顺序 + 实现』→ 进入方案对比」 |
| C3 | 40–61 | `03 / 方案对比` / **五种做法摆上桌：只有一种进入实现** | A–E 五行对比表（方案 / 做法 / 规模代价 / 闭环 / 定位，40.45 + i·0.55 s 逐行出现）：A 共享表 Q（源码 111,826 B + 表 8,947 B，历史对照 · 已移除）、**B Q-free 高亮**（43.4–44.0 s 高亮；源码 59,131 B，3,243–6,961 B，12/12 + 第二圈，唯一实现 · 主线）、C 纯字面嵌套（无法闭环）、D 原版 QR.rb（128 棒 13,664 B，三道压缩，前导原版 · 未运行）、E 自读源文件（非 quine，排除）；49.5–50.2 s 注记「A / C / E 只在对比表出现；B 是本期唯一实现；D 是前导原版（源码阅读，未运行）」 |
| C4 | 61–87 | `04 / 机制` / **Q-free：一棒包一棒，不用共享表** | 61–73 s：机制卡「没有共享表：一棒套一棒」（外壳前缀 + 下一棒完整源码 + 外壳后缀，61.45 s 起逐框）+ JavaScript 生成器真实源码片段（3,243 B，`f.toString()` 自打印）；右侧 12 节点环按执行序列排布（JS 起点），61.3 s 起流动光点沿环前进（每 0.66 s 一跳）；72.5–73.0 s 交叉淡入到包装阶梯：11 层包装（Ruby 6,961 B → Go 6,904 → … → Python 3,485 → JavaScript 生成器 3,243 B），73.0 s 起每 0.55 s 一行，条形随字节收缩，环中心显示 `Q-free 环 / 3,243 B 生成器 / 11 层字面包装 · 无共享表` |
| C5 | 87–110 | `05 / 实测` / 12 跳逐字节相等，第二圈仍闭合 | 顶部三徽章「12 / 12 OK」「lap 2 OK」「无共享表 Q」（87.4 s 起）；12 行 Q-free 实测表（87.55 s 起每 0.16 s 一行）：跳号、年份、语言、执行命令（`node` / `ruby` / `go` / `rustc` / `node (TS)` / `zig` / `gcc` / `awk` / `g++` / `perl` / `bash` / `python3`）、`file → target`（闭合行橙色 + ↺）、输出字节、sha256 前 12 位、编译/运行耗时、OK；90.2–90.6 s 底部注记「闭合：Python 3 输出 = JS 生成器（sha256 617758b54289）· 源码 3243–6961 B · 纯 ASCII + LF · 第二圈一致」 |
| C6 | 110–130 | 下一步预告 · 多媒体接力 / **换介质接力** / 让图片、文档、声音都来传一棒 | 110.2–110.7 s 落版；四枚介质胶囊「PNG · Piet」「PostScript」「MIDI」「XSLT / SVG」（111.0 s 起每 0.2 s 一枚）；112.2–112.7 s 摘要卡「Chrono-Relay MVP · 12 种语言 · 1972 → 2016」+「代码 demo/chrono-relay · 实测 run/qfree/report-qfree.json」+「Q-free 闭环 · 12/12 逐字节闭合 · 第二圈一致」；114.0–114.6 s 署名「Quine Relay 玩法 Demo · 基于 boltomli/quine-relay（plan/videos-and-remix 分支 · MIT License）」 |

时间轴实现：`render(t)` 按章节窗口调用 `sceneC0..C6`（`t<6 / <17 / <40 / <61 / <87 / <110 / else`），章节边界由 `drawCurtain(t)` 淡入淡出；右上角章节标签与 7 段进度条由 `drawChrome(t)` 绘制（顶部跑马灯文案 `CHRONO-RELAY — 12 LANGUAGES · 1972 → 2016`）；字幕由 `drawSubs(t)` 统一从 `data.js` 的 `subs` 读取（与 SRT 同源）。

## 6. 字幕全文（26 条，每条两行）

烧录字幕与 `out/chrono-relay.srt` 共用 `extract-data.mjs` 的 `SUBS`；每条手写断成两行，画面默认 50px（超宽自动收小，最低 38px）。

| # | 起止 (s) | 字幕（两行） |
| --- | --- | --- |
| 1 | 0:00.20–0:03.00 | 「年代重排」不再只是设想，现在真的跑起来了：<br>12 种语言，按首次出现年份首尾相接。 |
| 2 | 0:03.15–0:05.80 | Chrono-Relay：先看前导，再看方案，<br>最后跑通 Q-free 闭环。 |
| 3 | 0:06.20–0:08.50 | 1972 年 C，1977 年 AWK，1985 年 C++ ——<br>每个年代都有新面孔。 |
| 4 | 0:08.70–0:11.00 | 1987 Perl，1989 Bash，1991 Python，<br>脚本语言接连登场。 |
| 5 | 0:11.20–0:13.40 | 1995 JavaScript 与 Ruby 同年，<br>2009 Go，2010 Rust。 |
| 6 | 0:13.60–0:16.70 | 最后是 2012 TypeScript 与 2016 Zig：<br>12 种语言集齐，先看前导怎么插入。 |
| 7 | 0:17.20–0:21.50 | 前导来自视频 02+《在自打印里插进一种语言》：<br>原版 QR.rb 用 90 段带 PREV 洞的模板套出 128 棒。 |
| 8 | 0:21.70–0:25.80 | 13,664 字节压回自己：ABBREV、Re-Pair、<br>uroboros.txt 三道压缩把 4.69 MB 收回 13.7 KB。 |
| 9 | 0:26.00–0:30.30 | 插入一种语言 = 写一个 CodeGen 子类、<br>多折叠一层、多过一道 check、重算压缩。 |
| 10 | 0:30.50–0:35.00 | 128 棒变 129 棒仍然闭合；<br>但它只改「多一棒」，这期要把顺序和实现一起换。 |
| 11 | 0:35.20–0:39.20 | 先比较五种实现方案：<br>哪些能闭环，哪些只留在对比表。 |
| 12 | 0:40.20–0:44.80 | A 共享表 Q 要 8,947 B 的表，源码 111,826 B；<br>C 纯字面嵌套无法闭环；E 读源文件不算 quine。 |
| 13 | 0:45.00–0:49.20 | D 是前导原版 QR.rb：128 棒 13,664 B；<br>这张表里只有 B（Q-free）进入实现。 |
| 14 | 0:49.40–0:54.00 | B 用 3,243 B 的 JS 自打印生成器 + 11 层字面包装，<br>源码合计 59,131 B。 |
| 15 | 0:54.20–1:00.60 | 没有共享表、没有模板索引：<br>每棒只负责打印它怀里那一份下一棒源码。 |
| 16 | 1:01.20–1:05.40 | 机制：每棒是纯字面包装器，<br>外壳里原样嵌着下一棒的完整源码。 |
| 17 | 1:05.60–1:09.80 | 只有 JavaScript 例外：3,243 B 的生成器，<br>用 f.toString() 把自己打印出来。 |
| 18 | 1:10.00–1:15.00 | 包装器从 6,961 B 一路向内收到 3,485 B，<br>最后落到生成器，环就合上了。 |
| 19 | 1:15.20–1:20.20 | 外壳只是 heredoc / raw string / 字符串拼接，<br>没有共享表，也没有模板索引。 |
| 20 | 1:20.40–1:26.60 | 12 棒源码合计 59,131 B，3,243–6,961 B；<br>每一棒都能直接读、直接跑。 |
| 21 | 1:27.20–1:33.00 | 实测：12 跳全部逐字节相等，<br>最后一棒 Python 打印回 JS 生成器，第二圈一致。 |
| 22 | 1:33.20–1:38.80 | 源码纯 ASCII + LF；C/C++ 用 gcc/g++，<br>Go、Rust、Zig 现场编译。 |
| 23 | 1:39.00–1:44.20 | 不改 QR.rb，也不用共享表 Q：<br>从零写出的 Q-free 闭环，12/12 闭合。 |
| 24 | 1:44.40–1:49.60 | 前导、对比、机制、实测——<br>这期的实际实现只有一条路。 |
| 25 | 1:50.20–1:56.00 | 下一步预告：换介质接力——<br>让 PNG、PostScript、MIDI 也来传一棒。 |
| 26 | 1:56.20–2:03.00 | Chrono-Relay MVP · 12 种语言 · 1972 → 2016<br>全部结果与源码在仓库里。 |

## 7. 实测数据（画面数字的唯一来源）

数据来自 `video/chrono-relay/run-snapshot.json`（由 `demo/chrono-relay/run-qfree.mjs` 的实测报告裁剪而来；`run/qfree/report-qfree.json` 等生成物不入库）。

| 跳 | 年份 | 语言 | 执行命令 | 输出文件 | 字节 | sha256（前 12 位） | 编译 / 运行 | 结果 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | 1995 | JavaScript | node | `ring08_ruby.rb` | 6,961 | `56a1bf37d89a` | — / 39 ms | OK |
| 02 | 1995 | Ruby | ruby | `ring09_go.go` | 6,904 | `718dcbbbe419` | — / 46 ms | OK |
| 03 | 2009 | Go | go | `ring10_rust.rs` | 6,831 | `049466d85d21` | 35 ms / 33 ms | OK |
| 04 | 2010 | Rust | rustc | `ring11_typescript.ts` | 6,790 | `777c4cefd175` | 107 ms / 448 ms | OK |
| 05 | 2012 | TypeScript | node (TS) | `ring12_zig.zig` | 5,287 | `4e7de8e4d61a` | — / 110 ms | OK |
| 06 | 2016 | Zig | zig | `ring01_c.c` | 4,877 | `33c93a987aa0` | 517 ms / 324 ms | OK |
| 07 | 1972 | C | gcc | `ring02_awk.awk` | 4,033 | `096bc348912e` | 91 ms / 361 ms | OK |
| 08 | 1977 | AWK | awk | `ring03_cpp.cpp` | 3,655 | `74d675720f0b` | — / 8 ms | OK |
| 09 | 1985 | C++ | g++ | `ring04_perl.pl` | 3,550 | `32f710f26b37` | 80 ms / 421 ms | OK |
| 10 | 1987 | Perl 5 | perl | `ring05_bash.sh` | 3,515 | `09efa7adf374` | — / 14 ms | OK |
| 11 | 1989 | Bash | bash | `ring06_python.py` | 3,485 | `8cd7e2d276ac` | — / 11 ms | OK |
| 12 | 1991 | Python 3 | python3 | `ring07_javascript.js`（闭合） | 3,243 | `617758b54289` | — / 36 ms | OK |

第二圈：生成的 JavaScript 生成器再次打印 `ring08_ruby.rb`（sha256 `56a1bf37d89a`），一致。Q-free 环 12 跳 + 第二圈约 3 s。

对比表历史数据：A 共享表 Q 的 12 棒源码合计 111,826 B + 共享表 8,947 B（历史实测，实现脚本已从 demo 移除）；D 原版 `QR.rb` 为 128 棒 13,664 B（源码阅读，未运行）；C 纯字面嵌套不能闭环、E 自读源文件非 quine。详见 `demo/chrono-relay/README.md`。

## 8. 配乐（`music.mjs`）

- `music.mjs` 纯程序化合成 130 s 配乐：A 小调 / C 大调，80 BPM，pad 铺底 + 稀疏 bass pluck + 章节落点铃音/低频「咚」/噪声过渡 + Schroeder 混响；无采样、无外部素材、无版权问题，重跑同字节。
- 落点与画面同步（7 章时间轴）：0.12 s 开场、6.0 s 年代轴、6.5–15.3 s 12 张语言卡逐张铃音、16.15 s 胶囊、17.0 s 前导、17.45–18.35 s 前导事实、21.85 s 压缩条、25.9–28.45 s 四步插入卡（每 0.85 s 一步）、35.2 s 桥接句、40.0 s 方案对比、40.45–42.65 s 五行对比表逐行铃音、43.65 s B 行高亮、49.55 s 注记、61.0 s 机制、61.45 s 生成器卡、61.3 s 起 12 跳环 tick（每 0.66 s）、73.0 s 包装阶梯起点与 12 行 tick（每 0.55 s 一行，至 79.05 s）、79.3 s 阶梯收束、82.0 / 84.5 s 过渡铃音、87.0 s 实测表与 12 行 tick（每 0.16 s 一行）、89.4 s 闭合检查、90.4 s 实测注记、93.0 / 96.5 / 100.0 / 104.0 s 过渡铃音、110.0 s 多媒体预告、111.0–111.6 s 四枚介质胶囊、112.35 s 摘要卡、114.2 s 署名、120.0 s 结尾点名、120.35–128.45 s 收尾铃音。
- 同步报告（5 ms RMS 帧，hit 对比前 120 ms 基线）：19 个预期落点全部为正 jump（open dong +20.6 dB、C1 年代轴 +18.7 dB、C2 前导 +15.8 dB、压缩条 +5.9 dB、插入四步 +3.4 dB、桥接句 +2.7 dB、C3 方案对比 +17.9 dB、B 行高亮 +5.6 dB、注记 +4.1 dB、C4 机制 +13.3 dB、生成器 +1.9 dB、阶梯起点 +14.6 dB、阶梯收束 +3.4 dB、C5 实测表 +15.8 dB、闭合检查 +6.3 dB、C6 预告 +17.3 dB、介质胶囊 +5.1 dB、署名 +4.7 dB；最小 generator +1.9 dB）。
- 响度实测（ffmpeg `ebur128=peak=true`）：WAV **-24.7 LUFS、LRA 2.5 LU、真峰值 -7.4 dBFS**；AAC 封装进 MP4 后 **-24.7 LUFS、LRA 2.5 LU、真峰值 -7.5 dBFS**；WAV 首 50 ms -36.2 dBFS、末 150 ms -140.0 dBFS（静音收尾）。注：以上为脚本与 ffmpeg 测量，未经人耳试听。

## 9. 验证与命令

```sh
node demo/chrono-relay/doctor.mjs
node demo/chrono-relay/run-qfree.mjs           # 唯一实现：Q-free 12 棒环 + 第二圈
node video/chrono-relay/trim-snapshot.mjs      # 更新 run-snapshot.json
node video/chrono-relay/extract-data.mjs       # 断言并生成 data.js / SRT
node video/chrono-relay/render.mjs --stills 2.5,8.0,14.5,19.5,23.0,27.0,30.0,36.5,43.5,52.0,63.0,71.0,77.0,85.0,91.0,100.0,113.5,120.0
node video/chrono-relay/music.mjs              # 合成配乐 -> out/chrono-relay-bgm.wav
node video/chrono-relay/render.mjs --music video/chrono-relay/out/chrono-relay-bgm.wav --out video/chrono-relay/out/chrono-relay-16x9.mp4
node site/build.mjs                            # 重建站点并重跑五个场景的 extract-data.mjs
```

已执行的检查（2026-12-20）：`doctor.mjs` 全部 11 个命令 OK（C/C++ 检查 `gcc`/`g++`）；`run-qfree.mjs` exit 0、12/12 + 第二圈 OK（约 3 s）；`extract-data.mjs` 输出 `OK chrono-relay: 12 languages, 12 qfree hops, generator=3243B, total=59131B, source 3243-6961B, schemes=5, chapters=7, subs=26`；抽帧确认 C0/C1/C2 前导/C3 对比/C4 机制与阶梯/C5 实测/C6 收尾 画面无截断/重叠；`music.mjs` 130.000 s、19 个同步点 jump 全为正；成片经 ffprobe 核对：视频 H.264 1920×1080 30 fps 3,900 帧 130.000 s，音频 AAC 48 kHz 立体声 130.000 s，`ffmpeg -v error -i ... -f null -` 全片解码无错误，AAC 音轨 -24.7 LUFS / LRA 2.5 / 真峰值 -7.5 dBFS；`site/build.mjs` 通过（15 files checked，ref=plan/videos-and-remix）。

## 10. 诚实边界与待办

- 本片是**玩法 demo** 的实测分镜，唯一实现为**无共享表 Q** 的 Q-free 环（JS 自打印生成器 + 11 层字面包装），不是原版 `QR.rb` 的嵌套 + 压缩机制，片中不声称复现原版机制；前导章节（C2）只转述视频 02+ 对原版 `QR.rb` 的源码阅读结论（128 棒 / 13,664 B / 90 段模板 / 91 个 CodeGen 子类 / 4.69 MB 中间产物），**未在片中运行原版 128 步**；A/C/D/E 只在方案对比表出现，不参与实际实现与后续画面。
- 年份采用「首次公开发布 / 出现年」，目前仍是规划初值，**尚未逐条补权威来源链接**（JS 1995-05 早于 Ruby 1995-12 的同年排序口径已在 `demo/chrono-relay/README.md` 注明）。
- 本阶段不含 Swift；B 站发布链接未做（`site/series.js` 对应视频槽位保持预留）。
- `data.js` 中的耗时数字来自 committed `run-snapshot.json`；重新跑 `run-qfree.mjs` 后需依次执行 `trim-snapshot.mjs` 与 `extract-data.mjs` 刷新分镜数据。
- 配乐为程序化合成，未经过人耳试听；如需调整情绪或音量，改 `music.mjs` 的 `pads` 与各章 accents 后重跑合成与封装。
