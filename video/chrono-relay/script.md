# Chrono-Relay（90 秒）— HTML 分镜脚本与交付说明

对应规划：`plans/chrono-relay-demo.md`；对应实现：`demo/chrono-relay/`（零安装 12 语言闭环 MVP，合并早期「插入一种语言」实验）。本目录是视频分镜产物，不改 `QR.rb`、`Makefile`、`src/` 等仓库生成物；早期 5 语言原型与 `demo/qfree-ring/` 已清理。

**本版说明**：按最新要求「以零安装为基础先做 MVP，先不要 Swift，考虑 JS/C++/TS，同步更新 HTML 内容以准备视频」制作。成片**尚未导出**，当前交付为可实时播放、可逐帧抽图的单文件 HTML + Canvas 分镜，以及实测数据快照与 SRT 字幕。

## 1. 本版规格

| 项 | 值 |
| --- | --- |
| 分镜 | `index.html`（单文件 HTML + Canvas 2D，1920×1080 逻辑画布，确定性渲染 `render(t)`） |
| 时长 / 画幅 / 帧率 | 90.000 s（2,700 帧）· 1920×1080 · 30 fps |
| 章节 | 5 章（C0 引子 / C1 年代轴 / C2 闭环机制 / C3 实测 12/12 / C4 收尾） |
| 字幕 | 烧录画面内两行中文字幕 15 条；另生成 `out/chrono-relay.srt`（15 条，1,885 B）供后期对位 |
| 数据 | `extract-data.mjs` 读取 `run-snapshot.json` 并动态 import `demo/chrono-relay/langs.mjs` 复算源码校验，生成 `data.js`（`window.CR`，10,790 B）与 SRT；`data.js` / `out/` 被 gitignore |
| 预览 | 打开 `index.html` 直接实时播放：空格暂停/播放，左右方向键逐帧，底部进度条拖动；`?export=1` 为确定性导出模式 |
| 渲染脚本 | `render.mjs`：自动寻找本机 Chromium/Chrome/Edge（含 Playwright headless shell 缓存）→ CDP 逐帧取图 → ffmpeg H.264 MP4；`--stills` 抽 PNG 静帧到 `out/check/` |
| 成片 | **未导出**（本阶段只准备 HTML 内容） |

## 2. 数据校验（`extract-data.mjs`）

- 12 种语言与 `demo/chrono-relay/langs.mjs` 的 `RING` 逐项一致（key / name / year）。
- 共享表 Q 字节数（8,947 B）与本地重新 `buildRingSources()` 的结果一致。
- `run-snapshot.json` 的 12 阶段全部 `ok`，最终 12 跳全部 `match`，第二圈 `lap2.match === true`。
- 每一跳记录的输出字节数必须等于下一棒源文件字节数，目标文件名必须与 `langs.mjs` 一致。
- 任一条断言失败，脚本以非零退出码结束，站点构建随之中止。

## 3. 章节与分镜

| 章 | 时间 (s) | 标题 / kicker | 画面内容 |
| --- | --- | --- | --- |
| C0 | 0–10 | `QUINE RELAY · REMIX 01` / **Chrono-Relay** / 按年代排列的 12 语言闭环 | 背景 12 节点年轮依次点亮；标题与副题砸入；三胶囊「12 种语言」「1972 → 2016」「0 次安装」；脚注「零安装 · 共享表 Q · 每一跳逐字节校验」 |
| C1 | 10–28 | `01 / 年代轴` / 12 种语言，按首次出现年份排成一圈 | 1972–2016 横向年代轴；12 张语言卡按发布顺序交错落在轴两侧（1972 C → 1977 AWK → 1985 C++ → 1987 Perl 5 → 1989 Bash → 1991 Python 3 → 1995 JavaScript → 1995 Ruby → 2009 Go → 2010 Rust → 2012 TypeScript → 2016 Zig），卡片含年份、语言名、运行时；24.0 s 起「零安装 · 0 次 brew install」胶囊 |
| C2 | 28–51 | `02 / 机制` / 共享表 Q：每个程序都带同一张表 | 28–38 s：机制卡「每个程序 = pre[next] + Q + post[next]」，C 程序真实片段（Q 折叠为 `<Q · 8947 B>`），右侧 12 节点环与流动光点；38–51 s：阶段卡逐行点亮 12 次插入（1 棒 C 自打印 → 12 棒 Zig），右侧环形图按阶段高亮已插入节点，中心显示 `stage kk / 12`、`Q x,xxx B`、`<语言> 插入后 · 闭环` |
| C3 | 51–74 | `03 / 实测` / 12 跳逐字节相等，第二圈仍闭合 | 顶部三徽章「12 / 12 OK」「lap 2 OK」「0 次安装」；12 行实测表：跳号、年份、语言、运行时、`file → target`（闭合行橙色 + ↺）、字节、sha256 前 12 位、编译/运行耗时、OK；底部注记「第二圈：C 再打印 AWK（sha256 979a8b4c48c9）一致 · 源码 9071–9877 B · 纯 ASCII + LF · darwin/arm64 · node v26.15.1」 |
| C4 | 74–90 | 下一步 · 片尾预告的后半句 / **换介质接力** / 让 PNG、PostScript 也来传一棒 | 三枚介质胶囊「PNG · Piet」「PostScript」「XSLT / SVG」；摘要卡「Chrono-Relay MVP · 12 种语言 · 1972 → 2016」+ 代码/实测路径 + 「零安装 · 共享表 Q · 12/12 逐字节闭合 · 第二圈一致」；署名「Quine Relay 玩法 Demo · 基于 mame/quine-relay（MIT License）」 |

时间轴实现：`render(t)` 按章节窗口调用 `sceneC0..C4`，章节边界由 `drawCurtain(t)` 淡入淡出；右上角章节标签与 5 段进度条由 `drawChrome(t)` 绘制；字幕由 `drawSubs(t)` 统一从 `data.js` 的 `subs` 读取（与 SRT 同源）。

## 4. 字幕全文（15 条，每条两行）

烧录字幕与 `out/chrono-relay.srt` 共用 `extract-data.mjs` 的 `SUBS`；每条手写断成两行，画面默认 50px（超宽自动收小，最低 38px）。

| # | 起止 (s) | 字幕（两行） |
| --- | --- | --- |
| 1 | 0:00.20–0:04.50 | 片尾说的「年代重排」，现在真的跑起来了：<br>12 种语言，全部本机零安装。 |
| 2 | 0:04.70–0:09.20 | Chrono-Relay：按每种语言的首次出现年份，<br>排成一个首尾相接的闭环。 |
| 3 | 0:10.20–0:14.10 | 1972 年 C，1977 年 AWK，1985 年 C++ ——<br>每个年代都有新面孔。 |
| 4 | 0:14.30–0:18.10 | 1987 Perl，1989 Bash，1991 Python，<br>脚本语言接连登场。 |
| 5 | 0:18.30–0:22.30 | 1995 JavaScript 与 Ruby 同年，<br>2009 Go，2010 Rust。 |
| 6 | 0:22.50–0:27.00 | 最后是 2012 TypeScript 与 2016 Zig：<br>12 棒全部本机现成，0 次 brew install。 |
| 7 | 0:28.30–0:33.20 | 机制沿用共享表 Q：每个程序都带同一张表，<br>按索引取出下一棒的模板。 |
| 8 | 0:33.40–0:37.80 | 它先打印下一棒的 pre，再打印整张 Q，<br>最后打印 post —— 拼起来就是下一棒源码。 |
| 9 | 0:38.00–0:43.30 | 从 1 棒的 C 自打印开始，新语言插到闭合边上，<br>共享表 Q 从 1,199 字节涨到 8,947 字节。 |
| 10 | 0:43.50–0:50.00 | 1 棒、2 棒……到 12 棒，<br>每次插入都重新生成整个环，并且仍然闭合。 |
| 11 | 0:51.30–0:57.50 | 实测：12 跳全部逐字节相等，<br>最后一棒 Zig 打印回 C，第二圈仍然一致。 |
| 12 | 0:57.70–1:04.20 | 源码 9–10 KB，纯 ASCII + LF；<br>C/C++、Go、Rust、Zig 现场编译，其余直接执行。 |
| 13 | 1:04.40–1:12.80 | 这才是「年代重排」的第一版：<br>不装环境、不改 QR.rb，只验证闭环本身。 |
| 14 | 1:14.20–1:19.80 | 下一步，片尾预告的后半句：换介质接力——<br>让 PNG、PostScript 也来传一棒。 |
| 15 | 1:20.00–1:26.80 | Chrono-Relay MVP · 12 种语言 · 1972 → 2016<br>全部结果与源码在仓库里。 |

## 5. 实测数据（画面数字的唯一来源）

环境：macOS 27.3 arm64 · Node v26.15.1（2026-12-20 本地实测，见 `video/chrono-relay/run-snapshot.json` 与 `demo/chrono-relay/run/report.json`，后者为本地生成物不入库）。

共享表 Q 12 阶段：`1,199 → 2,205 → 3,495 → 3,783 → 4,153 → 4,403 → 4,741 → 5,001 → 5,553 → 6,691 → 7,081 → 8,947 B`（24 段）；最终源码 9,071–9,877 B。

| 跳 | 年份 | 语言 | 运行时 | 输出文件 | 字节 | sha256（前 12 位） | 编译 / 运行 | 结果 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | 1972 | C | clang | `ring02_awk.awk` | 9,449 | `979a8b4c48c9` | 42 ms / 326 ms | OK |
| 02 | 1977 | AWK | awk | `ring03_cpp.cpp` | 9,591 | `08c964619ee0` | — / 9 ms | OK |
| 03 | 1985 | C++ | clang++ | `ring04_perl.pl` | 9,090 | `639cd1904877` | 177 ms / 309 ms | OK |
| 04 | 1987 | Perl 5 | perl | `ring05_bash.sh` | 9,133 | `7c33f82fab75` | — / 14 ms | OK |
| 05 | 1989 | Bash | bash | `ring06_python.py` | 9,071 | `b81236474642` | — / 22 ms | OK |
| 06 | 1991 | Python 3 | python3 | `ring07_javascript.js` | 9,115 | `f868486b6455` | — / 30 ms | OK |
| 07 | 1995 | JavaScript | node | `ring08_ruby.rb` | 9,076 | `6d0a8d99ffef` | — / 49 ms | OK |
| 08 | 1995 | Ruby | ruby | `ring09_go.go` | 9,222 | `ecd972df6710` | — / 38 ms | OK |
| 09 | 2009 | Go | go | `ring10_rust.rs` | 9,515 | `38cab3326062` | 35 ms / 34 ms | OK |
| 10 | 2010 | Rust | rustc | `ring11_typescript.ts` | 9,141 | `a914947e4165` | 117 ms / 97 ms | OK |
| 11 | 2012 | TypeScript | node (TS) | `ring12_zig.zig` | 9,877 | `6e2e7bbc6f26` | — / 74 ms | OK |
| 12 | 2016 | Zig | zig | `ring01_c.c`（闭合） | 9,546 | `760e29a66d8b` | 527 ms / 409 ms | OK |

第二圈：C 再打印 `ring02_awk.awk`（sha256 `979a8b4c48c9`），一致。本地全 12 阶段约 16.5 s、`--ring` 约 6.2 s。

## 6. 验证与命令

```sh
node demo/chrono-relay/doctor.mjs
node demo/chrono-relay/run.mjs                 # 12 阶段 + 非闭合边对照 + 最终环
node demo/chrono-relay/run.mjs --control       # 只跑非闭合边对照（Zig 插到 C 与 AWK 之间）
node video/chrono-relay/extract-data.mjs         # 断言并生成 data.js / SRT
node video/chrono-relay/render.mjs --stills 2.0,21.5,31.0,45.2,56.0,68.0,84.0
# 需要导出成片时（本阶段未执行）：
node video/chrono-relay/render.mjs --out out/chrono-relay-16x9.mp4
```

已执行的检查（2026-12-20）：`doctor.mjs` 全部 11 个命令 OK；`run.mjs`（12 阶段 + 非闭合边对照，约 19.4 s）与 `run.mjs --ring` 均 exit 0、12/12 + 第二圈 OK，`--control` 对照同样 12/12 闭合；`extract-data.mjs` 输出 `OK chrono-relay: 12 languages, table=8947B, hops=12, source 9071-9877B, subs=15`；`render.mjs --stills` 页面就绪 `frames=2700 fps=30 holes=0`，无页面异常/告警，抽帧检查 C0/C1/C2/C3/C4 布局后修正了 3 处：C3 表头 `hexA()` 误传 rgba、C3 第 12 行与脚注重叠、C1 长语言名截断与 C2 阶段条与数值重叠（已重抽静帧确认）。

## 7. 诚实边界与待办

- 本片是**玩法 demo** 的实测分镜，机制为共享表 Q，不是原版 `QR.rb` 的嵌套 + 压缩机制；片中不声称复现原版机制。
- 年份采用「首次公开发布 / 出现年」，目前仍是规划初值，**尚未逐条补权威来源链接**（JS 1995-05 早于 Ruby 1995-12 的同年排序口径已在 `demo/chrono-relay/README.md` 注明）。
- 本阶段不含 Swift；成片配乐、旁白、B 站发布链接均未做（`site/series.js` 对应视频槽位保持预留）。
- `data.js` 中的耗时数字来自 committed `run-snapshot.json`（一次真实本地运行），重新跑 `run.mjs` 会更新本地 `run/report.json`，如需更新分镜数字请同步裁剪快照。
