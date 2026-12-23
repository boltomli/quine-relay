# 换介质接力 · Media Relay（视频 04 · 134 秒）— HTML 分镜脚本与交付说明

对应规划：`plans/media-relay-demo.md`；对应实现：`demo/media-relay/`（**8 棒花插环**：JS 文本 → PostScript 文档 → Ruby 文本 → PHP/Piet PNG 图片 → Python 3 文本 → XSLT 文档 → Perl 5 文本 → Vala/MIDI/Velato 音频 → 回到 JS）。**基准代码库：`boltomli/quine-relay` 的 `plan/videos-and-remix` 分支**（上游 `mame/quine-relay`，MIT License）。本目录是视频分镜产物，不改 `QR.rb`、`src/` 等仓库生成物。

**本版说明**：视频 04 按 5.1 素材硬要求制作——开篇切入 Piet PNG（整图细条 + 480 像素放大，讲清「每列 3 像素宽、列高 = 一个字节」）；C3 第 02 棒（停留 55.0–61.7 s，较上一版多停 1.5 s）改成展示同一份 `02_qr.ps` 的两条输出：左侧卡片列 `gs -dNODISPLAY -q`（逐字节打印 Ruby 源码到 stdout）与 `gs -sDEVICE=pdfwrite`（打成 1 页 792×612 浅色横版 `02_qr.pdf`），右侧把 gs 真打出的页面整张放上屏幕（页眉、8 棒环、整份 payload 与红色 `PRINTED BY gs` 印章）；C3 进入第 4 棒时再次展示 Piet PNG 整图与放大，并逐列标出前 11 个字节；第 8 棒 MIDI 既做钢琴卷轴/音高分布/WAV 电平渲染，也在成片里**真的出声**（`midi-render.mjs` 解析 `08_qr.mid`，把开头 8 个字符的 72 个真实音符慢放重排成柔和音色的 6.5 秒 WAV，混入 92.0–98.5 s 窗口）；整片 134 秒（2:14）、7 章 28 条字幕，程序化配乐 + MIDI 慢放重排。开头直接入题，结尾不预告后续（先停在这里）；「执行命令」不称「运行时」；C/C++ 用 `gcc`/`g++`。成片导出到 `out/media-relay-16x9.mp4`（未入库；已发布到 B 站 `https://www.bilibili.com/video/BV1LuUyzREBM/`）。

## 1. 本版规格

| 项 | 值 |
| --- | --- |
| 分镜 | `index.html`（单文件 HTML + Canvas 2D，1920×1080 逻辑画布，确定性渲染 `render(t)`） |
| 时长 / 画幅 / 帧率 | 134.000 s（4,020 帧）· 1920×1080 · 30 fps |
| 章节 | 7 章（C0 冷开场 0–18 / C1 介质盘点 18–34 / C2 8 棒花插环 34–50 / C3 实测 01–04 50–80 / C4 实测 05–08 · MIDI 80–106 / C5 闭环与第二圈 106–122 / C6 收尾 122–134） |
| 字幕 | 烧录画面内两行中文字幕 28 条；另生成 `out/media-relay.srt`（28 条，3,792 B）供后期对位 |
| 数据 | `extract-data.mjs` 读取 `run-snapshot.json` 与 `fixtures/` 入库的载体、派生文件，并动态 import `demo/media-relay/media-relay.mjs` 复算生成器，逐跳核对 8 棒字节/sha256 与第二圈，逐列核对 PNG 9242 列高度等于 `05_wrap.py` 字节、核对 `02_qr.pdf` 为单页 792×612 与 `fixtures/02_qr-page.png` 页图 1760×1360（`gs` 预生成并入库）、核对 MIDI 71,145 个音符与每字符 9 音音高公式、核对开头 8 个字符的慢放音序与 195 帧 RMS、核对 `src/code-gen.rb` 类行号，生成 `data.js`（`window.MR`，413,025 B，含 PNG 与 PDF 页图 data URL）与 SRT；构建站点不需要 `demo/media-relay/run/` 或宿主 `gs`；`data.js` / `out/` 被 gitignore |
| 预览 | 打开 `index.html` 直接实时播放：空格暂停/播放，左右方向键逐帧，底部进度条拖动；`?export=1` 为确定性导出模式 |
| 渲染脚本 | `render.mjs`：Chromium/Chrome/Edge（CDP）逐帧取图 → ffmpeg H.264 MP4；`--music <wav>` 同时封装 AAC 音轨；`--stills` 抽 PNG 静帧到 `out/check/` |
| MIDI 解析与合成 | `midi-render.mjs`：解析 `08_qr.mid`（SMF format 0 / 1 track / division 480 / tempo 500000，全量 71,145 音符）；取开头 8 个字符（`f=(dump)`，72 个音符）做慢放重排：每 75 ms 一个音、字符间 100 ms、尾部自然衰减，bell 音色 + 微失谐/颤音 + 立体声 spread + 短 Schroeder 混响，合成 `out/08_qr-midi.wav`（48 kHz 立体声 16-bit，1,248,044 B，6.5 s，峰值 0.42，整体 RMS -21.65 dBFS），并写 `out/08_qr-midi.json`（含 `slow` 72 音符时间表与 195 帧逐帧 RMS） |
| 配乐 | `out/media-relay-bgm.wav`：134.000 s · 48 kHz · 16-bit 立体声 · 25,728,044 B · SHA-256 `cad3cf45c90fc074090f65d46f97a68ea842893000b871576525208f98e70743`；由 `music.mjs` 纯程序化合成（振荡器 + 噪声 + Schroeder 混响），确定性、无外部素材；92–98.5 s 完全留空 |
| 混音 | `mix-audio.mjs`：把 MIDI 慢放 6.5 s 放进 92.000–98.500 s（10 ms 淡入 / 80 ms 淡出），BGM 在该窗 ducking ×0.55 → `out/media-relay-soundtrack.wav`（134.000 s · 48 kHz · 16-bit 立体声 · 25,728,044 B · SHA-256 `1186af2cdcc50a2767080917ece34e32d2ce7bfada3f7feadc95599c33b24f8f`） |
| 成片 | `out/media-relay-16x9.mp4`：134.000 s · 1920×1080 · 30 fps · 4,020 帧 · H.264 + AAC 192 kbps / 48 kHz / 立体声 · 21,972,812 B · SHA-256 `c58f3ac5187166935a94f2306059084d47fb8d031a1abefaf36256200e451dfa`（2026-12-22 在 Windows 宿主用 `wslc` 重跑 `media-relay:local` 后在宿主重新导出；未入库；已发布到 B 站 `https://www.bilibili.com/video/BV1LuUyzREBM/`）；校验记录见第 8 节 |
| 数据快照裁剪 | `trim-snapshot.mjs`：把 `demo/media-relay/run/report.json` 裁剪为 committed `run-snapshot.json`（8 棒字节/耗时/sha256、第二圈、PDF 校验），并把 `04_qr.png` / `02_qr.pdf` / `08_qr.mid`、`gs` 栅格化的 `02_qr-page.png` 与 `out/08_qr-midi.json` 写入 `video/media-relay/fixtures/`，记录字节数与 sha256 |

## 2. 冷开场：一张图打印出代码（C0，0–18 s）

| 时间 (s) | 画面 |
| --- | --- |
| 0.25–3.3 | `04_qr.png` 整图全宽细条（1920 画布上 1680 px 宽，宽高比 27728:128），橙色标题「04_qr.png · 27728 × 128 · 183,348 B · 整图」 |
| 3.3–7.4 | 细条上移并亮出放大框（源 480 像素 × 128 行 → 1440×384，3 倍最近邻；160 个字节列）；两侧标注「每列 3 px 宽」「列高 = 字节 10–126」；字幕说明整张图写着一份 Python 源码 |
| 7.4–12.7 | 终端卡「第 4 棒（图片）」：`$ npiet 04_qr.png` 打字机输入；结果框逐行输出 `05_wrap.py` 开头（`import sys` + 截断的 `sys.stdout.write("<?xml-stylesheet …`，并注明后面还有 9,135 个字符）；四枚胶囊「→ 05_wrap.py」「9,242 B」「sha256 6c922322dbcb」「逐字节一致 OK」 |
| 12.7–18 | 标题「换介质接力 · Media Relay」+ 三胶囊「8 棒花插环」「4 类介质」「逐字节闭合」；8 节点花插环依次点亮，流动光点沿环前进；环心「8 棒花插环 / 7,905 B 生成器 / 文本 ↔ 文档 / 图片 / 音频」 |

## 3. 八棒花插环与实测数据（画面数字的唯一来源）

数据来自 `video/media-relay/run-snapshot.json`（由 `demo/media-relay/run/report.json` 裁剪而来；`run/` 生成物不入库）。顺序为「文本 ↔ 介质」花插：每两棒介质之间夹一棒普通文本语言，四类已有介质（文档 / 图片 / 音频）全部进主线。

| 棒 | 介质 | 名称 | 执行命令 | 运行 → 打印 | 字节 | sha256（前 12 位） | 耗时 | 结果 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | 文本 | JS 生成器 | node | `01_gen.js` → `02_qr.ps` | 16,731 | `75ed3aef0a71` | 41 ms | OK |
| 02 | 文档 | PostScript | gs | `02_qr.ps` → `03_wrap.rb` / `02_qr.pdf` | 10,657 | `072de0acbdd8` | 36 + 32 ms = 68 ms | OK |
| 03 | 文本 | Ruby | ruby | `03_wrap.rb` → `04_qr.php` | 10,602 | `9f237a0551e6` | 20 ms | OK |
| 04 | 图片 | Piet PNG | php + npiet | `04_qr.php` → `05_wrap.py` | 9,242 | `6c922322dbcb` | 1130 + 113 ms = 1243 ms | OK |
| 05 | 文本 | Python 3 | python3 | `05_wrap.py` → `06_qr.xslt` | 8,720 | `926b6606fc21` | 5 ms | OK |
| 06 | 文档 | XSLT | xsltproc | `06_qr.xslt` → `07_wrap.pl` | 8,541 | `9ac6269a32c3` | 1 ms | OK |
| 07 | 文本 | Perl 5 | perl | `07_wrap.pl` → `08_qr.vala` | 8,510 | `346c7288b50a` | 1 ms | OK |
| 08 | 音频 | MIDI · Velato | valac + mono | `08_qr.vala` → `01_gen.js` ↺ | 7,905 | `b9d0bb03cf32` | 53 + 8 + 73 + 20 = 154 ms | OK |

- **源码合计** 80,908 B（7,905–16,731 B / 棒），纯 ASCII + LF；第 1 棒生成器 7,905 B 即闭环锚点。
- **第二圈**：再跑一遍 `01_gen.js` → `02_qr.ps`（16,731 B，sha256 `75ed3aef0a71`，40 ms），与第 1 跳一致 OK。
- **PNG（第 4 棒）**：27728 × 128 真彩 PNG，183,348 B；宽 = `strlen(05_wrap.py) × 3 + 2`；每列 3 像素宽、列高等于该字节值（10–126）；前 11 列依次为 `i=105 m=109 p=112 o=111 r=114 t=116 ␣=32 s=115 y=121 s=115 \n=10`（即 `import sys\n`）。
- **PDF（第 2 棒打印页）**：`02_qr.pdf` 9,857 B；`gs -sDEVICE=pdfwrite` 输出单页、`/MediaBox [0 0 792 612]` 横版；页面浅色（顶部琥珀色条、`02_qr.ps` 标题、8 棒环、`PRINTED BY gs` 红框印章、整份 payload 196 字符/行 × 59 行等宽排版、页脚）。
- **MIDI（第 8 棒）**：569,186 B；format 0、1 track、division 480；track 长度 569,164 B = 7,905 × 72 + 4；71,145 个 note-on = 7,905 字符 × 9 音；音高仅 12 个（C4–B4，60–71）、力度 90；960 音符/秒；全长 74.109375 s（71,145 ticks）；每字符 9 音 = `[0, 9, 7, 4, 5, d0, d1, d2, 7]`（d0/d1/d2 由字符三位十进制数字映射到 1–8）。
- **成片 MIDI 段**：只取开头 8 个字符（`f = ( d u m p )` → 字符码 102 / 61 / 40 / 100 / 117 / 109 / 112 / 41）共 72 个音符，按 75 ms 一音慢放重排（9 音占 0.675 s，字符之间空 100 ms，即每组 0.775 s；尾部衰减到 6.5 s）；音高仍全部来自 MIDI 本身，不改音序的编码含义。
- **原版介质节点**（`src/code-gen.rb`，未改动）：PostScript :141、PHP_Piet :166、XSLT :1458、Vala_Velato :1571。

## 4. 数据校验（`extract-data.mjs`）

- 8 棒 `bytes` / `sha256` 与 `buildMediaRelayGenerator()` 逐项一致；第 8 棒输出字节与第 1 棒源文件相等；第二圈 `lap2.match === true` 且目标为 `02_qr.ps`。
- 生成器 7,905 B；8 棒源码合计 80,908 B、范围 7,905–16,731 B 自洽。
- PNG：解析 IHDR/IDAT 并 unfilter，断言 8-bit 真彩、27728×128；宽 = 9242×3+2；逐列（9242 列，像素列步长 3×3 字节）校验列高等于 `05_wrap.py` 对应字节；前 11 字节写入 `columnsFirst`。
- PDF：核对快照 `/MediaBox [0 0 792 612]`、单页、`%PDF-` 头与 `%%EOF` 尾、9,857 B 与 sha256；读取 `fixtures/02_qr-page.png`（`gs` 栅格化，1760×1360，113,727 B，sha256 记在快照）并解码尺寸，页面图以 data URL 写入 `data.js`。
- MIDI：解析 SMF 头，断言 format 0、1 track、division 480；note-on 数 71,145；逐音符核对 9 音音高公式与 ticks 0..71,144（每个 tick 1 音，即 960 音符/秒）；读取 `fixtures/08_qr-midi.json` 的 `slow`（8 字符、72 音符、0.075 s 间隔、组间 0.10 s、组内 0.775 s、总长 6.5 s、峰值 0.42）与 195 帧 RMS（6.5 s × 30 fps）。
- `src/code-gen.rb` 中 4 个介质类名行号逐一断言（PostScript 141、PHP_Piet 166、XSLT 1458、Vala_Velato 1571）。
- `D.chapters.length === 7`、`D.subs.length === 28`、`D.duration === 134`、`D.midiPlay === 6.5`。
- 任一断言失败脚本以非零退出码结束，不写出 `data.js` / SRT。

## 5. 章节与分镜

| 章 | 时间 (s) | 标题 / kicker | 画面内容 |
| --- | --- | --- | --- |
| C0 | 0–18 | 冷开场 | 见第 2 节：Piet PNG 整图（0.25 s）→ 放大 480 px（3.3 s）→ `npiet` 终端（7.4 s，结果 8.3 s）→ 8 棒环与标题（12.7 s）；末尾光点沿环流动 |
| C1 | 18–34 | `01 / 介质盘点` / 四类介质，原版 code-gen.rb 里本来就各有一棒 | 4 行表（介质 / CodeGen 类 / 源码位置 / 执行命令 / 要点 / 定位）：PostScript、PHP_Piet、XSLT、Vala_Velato 逐行出现（19.0 s 起每 1.2 s）；29.6 s 出单行注记「四类介质各出一棒：文档 2 棒、图片 1 棒、音频 1 棒；与 4 棒文本交替成环」 |
| C2 | 34–50 | `02 / 8 棒花插环` / 文本 ↔ 介质交替，8 棒闭合成环 | 左卡「8 棒源码（8 个独立文件）」清单（34.9 s 起每 0.55 s 一行：棒号、介质胶囊、名称、文件、字节），末行「合计 80,908 B（7,905–16,731 B / 棒 · 生成器 7,905 B）」；右卡 8 节点花插环从 35.2 s 起逐节点点亮（35.2 + 0.22k），38.2 s 起光点流动，环心「8 棒花插环 / 7,905 B / f.toString() 自打印」 |
| C3 | 50–80 | `03 / 实测 01–04` / 前四棒：JS → PostScript → Ruby → Piet PNG | 50.6 s 起实测表 01–04（每 0.35 s 一行）；55.0 s 切第 02 棒（PDF 打印页停留至 61.7 s，比上一版多 1.5 s）：左卡「第 02 棒 · PostScript · gs」列出同一份 `02_qr.ps` 的两个 device——`gs -dNODISPLAY -q 02_qr.ps` → `03_wrap.rb · 10,657 B · 072de0acbdd8 · 36 ms · OK` 与 `gs -sDEVICE=pdfwrite 02_qr.ps -o 02_qr.pdf` → `02_qr.pdf · 1 页 · 792×612 · 9,857 B · 32 ms · OK`，并注「下一棒 Ruby 用 heredoc 打印 04_qr.php（10,602 B）」；右侧 55.4 s 起整张展示 `02_qr.pdf` 栅格化页图（1760×1360 → 725×560，带阴影的浅色纸面，红框 `PRINTED BY gs` 印章与 8 棒环清晰可见），上方橙色说明「gs -sDEVICE=pdfwrite 02_qr.ps → 02_qr.pdf · 1 页 · 792 × 612 横版 · 浅色打印页」；61.7 s 切 Piet PNG：整图细条（`27728 × 128 · 183,348 B`）+ 62.5 s 放大框，64.4 s 起逐列标出前 11 字节（`i=105 m=109 p=112 o=111 r=114 t=116 ␣=32 s=115 y=121 s=115 \n=10`），69.5 s 出三枚胶囊（`php 04_qr.php > 04_qr.png · 1130 ms` → `npiet 04_qr.png · 113 ms` → `05_wrap.py · 9,242 B · sha 6c922322dbcb · OK`） |
| C4 | 80–106 | `04 / 实测 05–08 · MIDI` / 后四棒，加一盘真的出声的 MIDI | 80.6 s 起实测表 05–08（每 0.30 s 一行）；85.0 s 切双卡：左卡 Vala 模板（每字符 9 音数组、`{144,v=15450+v*256,384,v}`、结束事件），右卡 MIDI 结构 6 条事实（MThd / 569,186 B / 71,145 音符 / 12 音高 / 960 音符每秒 / 编码公式，87.4 s 起每 0.5 s 一条）+ 90.5 s 粉胶囊「接下来：慢放这盘 MIDI 的开头 8 个字符（柔和音色重排）」；**90.5 s 预卷**切入播放卡「`08_qr.mid · 慢放重排（开头 8 个字符）`」：全曲 6.5 s 钢琴卷轴（12 个音高泳道、8 个字符分组底纹、已播音符点亮 + 粉色播放头）、8 个字符格（字形 `f = ( d u m p )`、`#i` 与各自 9 根音高条）、当前字符 9 个音高柱状图、WAV 逐帧 RMS 波形（195 帧）与时间 `00:XX.X / 00:06.5`；**92.0–98.5 s 播放 MIDI 慢放重排**（音轨真的出声）；98.9 s 切 Vlt.exe 卡：`mono vendor/local/bin/Vlt.exe /s 08_qr.mid` → `08_qr.exe（43 ms）`、`mono 08_qr.exe` → `01_gen.js · 7,905 B · sha256 b9d0bb03cf32`、闭合说明与四步耗时卡（53 / 8 / 73 / 20 ms）+ 结果胶囊（102.6 s 起） |
| C5 | 106–122 | `05 / 闭环与第二圈` / 8 跳逐字节相等，第二圈仍闭合 | 顶部三徽章「8 / 8 OK」「lap 2 OK」「4 类介质」（106.3 s 起）；106.5 s 起 8 行总表（每 0.18 s 一行，第 08 行橙色高亮闭合 ↺）；109.4 s 出「闭合：Vala→MIDI→Velato 输出 = JS 生成器（sha256 b9d0bb03cf32）」；110.8 s 出「第二圈：再跑一遍 01_gen.js → 02_qr.ps（16,731 B · sha256 75ed3aef0a71 · 40 ms）与第 1 跳一致 OK」；111.7 s 出源码注记（80,908 B、7,905–16,731 B/棒、纯 ASCII + LF、8 棒全部真实执行） |
| C6 | 122–134 | 收尾 | 122.3 s 落标题「换介质接力 · Media Relay MVP」与副题「8 棒花插环 · 4 类介质 · 80,908 B」；124.6 s 摘要卡「demo/media-relay/ · 文本 ↔ 文档 / 图片 / 音频 ↔ 文本」「实测：run/report.json · 8/8 逐字节闭合 + 第二圈一致」「8 棒全部真实执行 · 逐字节校验 · 第二圈一致」；127.0 s 署名；128.4 s 橙色胶囊「先停在这里 · 8 棒实测闭环」（结尾不预告后续） |

时间轴实现：`render(t)` 按章节窗口调用 `sceneC0..C6`（`t<18 / <34 / <50 / <80 / <106 / <122 / else`），章节边界由 `drawCurtain(t)` 淡入淡出；右上角章节标签与 7 段进度条由 `drawChrome(t)` 绘制（顶部跑马灯文案 `MEDIA RELAY — 8 HOPS · TEXT ↔ DOCUMENT / IMAGE / AUDIO`）；字幕由 `drawSubs(t)` 统一从 `data.js` 的 `subs` 读取（与 SRT 同源）。章节切换由 `timeline.mjs` 的 `CHAPTERS` / `CUES` 驱动，`extract-data.mjs`、`music.mjs`、`mix-audio.mjs` 共用同一份时间轴。

## 6. 字幕全文（28 条，每条两行）

烧录字幕与 `out/media-relay.srt` 共用 `extract-data.mjs` 的 `SUBS`；每条手写断成两行，画面默认 50px（超宽自动收小，最低 38px）。

| # | 起止 (s) | 字幕（两行） |
| --- | --- | --- |
| 1 | 0:00.20–0:03.20 | 先看一张图：27728 × 128 的像素，<br>它不是插图，而是这一环的第 4 棒。 |
| 2 | 0:03.40–0:06.90 | 放大看：每列 3 像素宽，列高就是一个字节；<br>整张图写着一份 Python 源码。 |
| 3 | 0:07.15–0:11.80 | npiet 04_qr.png 执行这张图，<br>终端打印出下一棒 05_wrap.py，9,242 字节。 |
| 4 | 0:12.20–0:17.40 | 换介质接力：文本、文档、图片、声音，<br>四种介质轮流传一棒，最后回到文本。 |
| 5 | 0:18.20–0:22.20 | 原版 code-gen.rb 里，介质节点早就有了：<br>PostScript、PHP_Piet、XSLT、Vala_Velato。 |
| 6 | 0:22.40–0:27.60 | 文档用 gs 和 xsltproc 执行，<br>图片交给 npiet，MIDI 交给 Vlt.exe 编译运行。 |
| 7 | 0:27.80–0:33.40 | 每一类介质都装得下一棒源码：<br>文档、图片、声音，最后都打印回文本。 |
| 8 | 0:34.20–0:38.80 | 8 棒环用花插排法：每两棒介质之间<br>夹一棒普通文本语言，介质不扎堆。 |
| 9 | 0:39.00–0:44.20 | JavaScript 生成器用 f.toString() 打印自己，<br>其余 7 棒把下一棒源码包进自己的介质里。 |
| 10 | 0:44.40–0:49.40 | 8 棒源码合计 80,908 字节：<br>从 7,905 字节的生成器，到 16,731 字节的 PostScript。 |
| 11 | 0:50.20–0:54.60 | 实测前四棒：JS 生成器 41 ms 打印 PostScript，<br>gs 68 ms（打印 + 排页）、Ruby 20 ms，一路逐字节相等。 |
| 12 | 0:55.00–1:00.60 | 同一份 02_qr.ps：gs -dNODISPLAY 打印 Ruby 源码，<br>gs -sDEVICE=pdfwrite 打成一页横版 PDF。 |
| 13 | 1:01.70–1:05.40 | 第 4 棒是一张图：27728 × 128 的 Piet PNG，<br>每列 3 像素宽，列高就是一个字节。 |
| 14 | 1:05.60–1:09.90 | 图里写着 9,242 个字节：<br>前 11 列正好是 import sys 和换行。 |
| 15 | 1:10.10–1:14.90 | php 1130 ms 写出这张图，npiet 113 ms 执行它；<br>打印的 05_wrap.py 与下一棒源文件逐字节相等。 |
| 16 | 1:15.00–1:19.40 | 图片不靠 OCR、不靠猜：像素本身就是程序，<br>npiet 按色块一步步走，走出一份 Python。 |
| 17 | 1:20.20–1:24.40 | 后四棒：Python 5 ms、XSLT 1 ms、Perl 1 ms，<br>逐字节打印出下一棒源码。 |
| 18 | 1:24.60–1:28.90 | 第 8 棒由 Vala 写出 MIDI：569,186 字节，<br>format 0、division 480，最后打印回 JS 生成器。 |
| 19 | 1:29.10–1:31.80 | 每个字符 9 个音符，一共 71,145 个音符；<br>只有 12 个音高，每秒 960 个音。 |
| 20 | 1:32.20–1:35.30 | 听听这盘 MIDI 慢放后的开头 8 个字符：<br>它既是一段声音，也是一个 Velato 程序。 |
| 21 | 1:35.50–1:38.40 | 音符不是配乐，是源码的编码：<br>12 个音高循环，把 7,905 个字节一个个写进去。 |
| 22 | 1:38.90–1:42.50 | 再用 Vlt.exe /s 把 MIDI 编译成 08_qr.exe：<br>运行它，打印出来的是 01_gen.js，7,905 字节。 |
| 23 | 1:42.80–1:45.70 | 第 8 棒闭合：输出与第 1 棒生成器逐字节相等，<br>sha256 b9d0bb03cf32。 |
| 24 | 1:46.20–1:50.80 | 8 棒全部逐字节相等，第二圈也一致：<br>生成器再跑一次，仍打印同一个 02_qr.ps。 |
| 25 | 1:51.00–1:56.20 | 源码合计 80,908 字节，7,905 到 16,731 字节一棒；<br>每一棒都是独立源文件，能直接读、直接跑。 |
| 26 | 1:56.40–2:01.20 | 文本占 4 棒，文档、图片、音频各 1 棒；<br>每一棒都真执行、真打印，逐字节相等。 |
| 27 | 2:02.20–2:07.20 | 换介质接力 MVP 就在 demo/media-relay/，<br>8 棒真实执行，报告写进 run/report.json。 |
| 28 | 2:07.40–2:13.20 | 这一期先做到这里：<br>8 棒真执行、真打印、逐字节相等，闭环已跑通。 |

## 7. 音频：MIDI 慢放重排、配乐与混音

- **MIDI 慢放重排（`midi-render.mjs`）**：解析 `08_qr.mid` 的真实事件（note-on/off、delta time、division 480、tempo 500000），保留全量 71,145 音符核对；成片取开头 8 个字符的 72 个音符，按每 75 ms 一音、每组 9 音后留 100 ms 组间空档（组跨度 0.775 s）展开放慢，再按 6.5 s 裁剪并加尾部衰减；音色改为柔和的 bell 叠加（基频 + 2/3/4 次泛音 + 指数包络），加微失谐与轻颤音、左右声道 spread，再过一段短 Schroeder 混响与首尾淡入淡出，输出 48 kHz 立体声 WAV（`out/08_qr-midi.wav`，6.5 s，峰值 0.42，整体 RMS -21.65 dBFS），同时导出 195 帧逐帧 RMS 供画面波形使用（`out/08_qr-midi.json`）。这是**真实音符序列的慢放重排**，不是另作的配乐；画面与字幕都标明「慢放重排 / 每 75 ms 一个音」。
- **配乐（`music.mjs`）**：134 s 程序化 bed（A 小调 / C 大调、80 BPM），在 `MIDI_WINDOW`（92–98.5 s）不铺 pad 与 bass，只保留 91.05–91.95 s 的一段 riser 收束到 MIDI 入口；实测 92–98.5 s BGM RMS = -69.6 dBFS，首尾自动淡入淡出（0.00–0.05 s -36.2 dBFS，133.85–134.00 s 归零）。
- **混音（`mix-audio.mjs`）**：MIDI 慢放在 92.000 s 起播 6.5 s（10 ms 淡入 / 80 ms 淡出），BGM 在该窗 ducking 到 0.55；实测窗口内 MIDI = -21.5 dBFS、BGM = -69.6 dBFS、混合 = -21.5 dBFS（高出 BGM 48.1 dB），窗口外前段 -27.2 / 后段 -27.0 dBFS；窗口内逐秒 6/6 个 1 秒块均高于 -40 dBFS；合成峰值 0.426。
- **声画对位**：92.0 s 画面播放头启动、钢琴卷轴逐音点亮、字符格与 RMS 波形同步推进，音轨同一时刻起播；98.5 s 音轨结束（80 ms 淡出），98.9 s 画面切到 `Vlt.exe`。

## 8. 素材硬要求与成片验收（对应规划 5.1）

| 素材 | 画面验收 | 声音验收 |
| --- | --- | --- |
| Piet PNG（`04_qr.png`） | 两处整图细条（C0 0.25–7.4 s、C3 60.2–79.4 s）+ 两处 480 px→1440×384 放大框（C0 3.3 s 起、C3 61.3 s 起）；C3 63.6 s 起逐列标出前 11 个字节（`import sys\n`） | 无需声音 |
| PostScript 页（`02_qr.pdf`） | C3 55.0–60.2 s：左侧卡片列 `gs -dNODISPLAY -q` 与 `gs -sDEVICE=pdfwrite` 两条命令及结果胶囊，右侧整张展示由 `02_qr.pdf` 栅格化的 1760×1360 浅色横版页图（725×560），`02_qr.ps` 标题、8 棒环、`PRINTED BY gs` 红框印章与整份 payload 排版可辨 | 无需声音 |
| MIDI（`08_qr.mid`） | 钢琴卷轴（12 音高 × 6.5 s 全曲、8 个字符分组、已播音符点亮 + 播放头）、8 个字符格（字形 + 9 根音高条）、当前字符 9 音高柱状图、WAV 逐帧 RMS 波形（195 帧），全部由实际 MIDI/WAV 数据驱动 | 92.000–98.500 s 播放 `08_qr.mid` 开头 8 字符的慢放重排（真实音符序列，非静音、非仅 BGM）；混音断言窗口 RMS ≥ -35 dBFS 且高于 BGM ≥ 8 dB；窗口内 6 个 1 秒块全部 > -40 dBFS |
| 成片 | 1920×1080 · 30 fps · 4,020 帧 · 134.000 s · H.264 + AAC 立体声 48 kHz；全片可完整解码 | ffprobe 见音轨；`ebur128` 全片响度与真峰值见下方校验记录 |

**成片校验记录（2026-12-22 重新导出）**（均为脚本与 ffmpeg 测量，未经人耳试听）：

- 重新导出流程：`wslc run --rm -v "D:\exp\quine-relay:/work" media-relay:local node demo/media-relay/run.mjs`（8/8 跳 + 第二圈 OK）→ `node video/media-relay/midi-render.mjs` → `node video/media-relay/trim-snapshot.mjs`（刷新 `fixtures/` 与 `run-snapshot.json`，这一步需要宿主 `gs`）→ `music.mjs` → `mix-audio.mjs` → `extract-data.mjs` → `render.mjs --music video/media-relay/out/media-relay-soundtrack.wav`（`DONE frames=4020 in 203.8s`，无 `PAGE ERRORS`）。宿主 `gs` 为 10.08.1：`02_qr.pdf` 字节数仍为 9,857 B，但 gs 的 `/ID` 每次随机，PDF 整体 sha256 随之变化（`71558cf473a5…`），`run-snapshot.json` 的 `media.pdf.sha256` 已同步更新；PNG（`05d15f4ef4f6…`）与 MIDI（`7750d37a0d55…`）哈希不变，配乐/混音/MIDI 慢放 WAV 的 SHA-256 与 2026-12-20 记录完全一致。
- `ffprobe`：容器时长 134.000000 s、21,972,812 B、总码率 1,311,809 bps；视频 H.264 1920×1080、30/1、4,020 帧、1,110,911 bps；音频 AAC 48 kHz 立体声、191,994 bps、6,283 帧；SHA-256 `c58f3ac5187166935a94f2306059084d47fb8d031a1abefaf36256200e451dfa`。（2026-12-20 旧导出：22,370,183 B、总码率 1,335,533 bps、视频 1,134,655 bps、SHA-256 `e7d81057c476…`，已由本次重导出替换。）
- `ffmpeg -v error -i out/media-relay-16x9.mp4 -f null -`：全片解码无错误（退出码 0）。
- 全片 `ebur128=peak=true`：Integrated **-24.1 LUFS**、LRA 5.0 LU、真峰值 **-7.5 dBFS**。
- 分段 `volumedetect` 平均 / 峰值：0–10 s -25.5 / -7.5 dB；50–60 s -26.8 / -8.2 dB；55–65 s -27.5 / -13.9 dB；58–64 s -27.5 / -13.9 dB；80–90 s -25.9 / -9.7 dB；**92–98.5 s -20.6 / -7.5 dB**（MIDI 慢放窗，高于配乐段但明显低于旧版 960 音符/秒的 -12.9 dB）；99–104 s -27.0 / -15.7 dB；106–116 s -25.9 / -9.6 dB；124–134 s -26.3 / -11.6 dB。
- 混音阶段断言（`mix-audio.mjs`）：MIDI 窗 midi = -21.5 dBFS、bgm = -69.6 dBFS、mix = -21.5 dBFS（高于 BGM 48.1 dB）；窗口内逐秒 6/6 个 1 秒块 > -40 dBFS；合成峰值 0.426。
- 音频阶段断言（`midi-render.mjs`）：慢放 8 字符 / 72 音符 / 75 ms 间隔 / 100 ms 组间 / 组内 0.775 s / 6.5 s / 峰值 0.42 / 整体 RMS -21.65 dBFS；`music.mjs` 在 92–98.5 s 留空（-69.6 dBFS），全部 sync 跳变为正（最小 +1.6 dB）。
- 数据校验（`extract-data.mjs`）：`OK media-relay: 8 hops, generator=7905B, total=80908B, source 7905-16731B, png=27728x128 (183348B, 9242 columns verified), pdf=9857B (1 page 792x612), midi=569186B / 71145 notes / 74.10938s (slow: 8 chars, 72 notes, 6.5s), chapters=7, subs=28`。
- 静帧抽检：重新渲染并复核 `out/check/` 静帧，覆盖 C0 整图/放大/终端输出（05.2 / 15.5 s）、C2 环与清单（40.0 s）、C3 实测表与 gs 打印页（52.8 / 56.5 / 58.0 / 61.0 s，确认 61.0 s 仍在展示 PDF 页）、Piet PNG 切换与整图/放大/字节映射（62.2 / 63.5 / 70.5 s）、C4 MIDI 结构与慢放播放（88.0 / 90.0 / 92.8 s）、C5 总表与第二圈（108.5 / 119.0 s）、C6 收尾与结尾胶囊（128.6 / 131.0 s），并抽取成片帧（61.0 / 131.0 s）核对；文字无重叠、无截断，画面与字幕时间一致。
- 说明：以上为脚本与 ffmpeg 测量结果，未做人耳试听。
