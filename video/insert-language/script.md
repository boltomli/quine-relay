# 《在自打印里插进一种语言》228 秒 — 脚本与交付说明

对应规划：`plans/video-02-nested-dolls.md`（**原版机制版**：回到 mame/quine-relay 仓库原版 `QR.rb` 的真实实现，不再使用自造 Q 表演示或 Chrono-Relay 年代叙事）。本目录是视频 2 的实现产物；仓库既有生成物（`src/`、`Makefile`、`QR.rb`、`README.md`、`langs.png`）未改动。按当前阶段要求：**只打磨文本与 HTML 分镜，未导出成片 MP4**。

## 1. 规格

| 项 | 值 |
| --- | --- |
| 场景 | `index.html`（单文件 HTML + Canvas 2D 确定性 `render(t)`），浏览器打开即可播放；`?export=1` 隐藏 UI 供逐帧导出 |
| 时长 / 帧率 | 228.000 s（6,840 帧，最大可 seek 帧 6,839）· 1920×1080 · 30 fps |
| 数据 | `extract-data.mjs` → `data.js`（`window.ILI`，gitignore）；`out/insert-language.srt`（23 条字幕，gitignore） |
| 数据来源 | 全部从仓库真实文件读取并断言：`QR.rb`（LF 归一化后 13,664 B / 61 行 / 223 列 / sha256 前缀 `01424c50ff47`）、`Makefile`（128 步链）、`video/nested-dolls/spoiler-tree.json`（真实中间生成物大小）、`src/code-gen.rb`（模板、6 个 check、91 个 CodeGen 子类、GenSteps、rp Re-Pair 辅助）、`src/QR.rb.gen.rb`（inject 折叠、check 钩子剥离、run_check、ABBREV、uroboros.txt 挖洞）、`src/uroboros.txt`（59×211 洞模板） |
| 导出 | `node render.mjs --stills 2,15,30,...` 输出 PNG 到 `out/check/` 做目视验证；完整 `node render.mjs`（headless Edge CDP + ffmpeg libx264，静音无音轨）**本阶段未运行** |
| 字体 | Consolas（mono）/ Microsoft YaHei（中文），系统字体，无外部依赖 |

## 2. 原版机制事实表（每个数字都有断言）

| 事实 | 值 | 来源 |
| --- | --- | --- |
| 环的步数 | 128 步：首步 Ruby → Rust（QR.rs），末步 REXX → Ruby（QR2.rb = QR.rb） | `Makefile` |
| `QR.rb` | 13,664 B · 61 行 · 223 列 · sha256 前缀 `01424c50ff47` | `QR.rb`（LF 归一化） |
| 模板结构 | `CodeGen` 子类共 91 个（含最后的 `Ruby_`）；`GenSteps[0..-2]` 折叠 90 段模板，覆盖 128 个语言文件/步；多语言模板如 `Python_R_Ratfor_Rc_REXX` 一次串起 5 种语言 | `src/code-gen.rb`（`Class < CodeGen`、`gen_step` :21、`GenSteps` :1777） |
| 自引用种子 | `"eval$s=%q(#$s)"`：双引号里的 `#$s` 求值时插入外层程序正文 `$s` | `src/QR.rb.gen.rb` :6–10 |
| 折叠 | `inject` 从种子出发由内向外套 90 段模板；每个 `PREV` 洞先包成 `check[name, code, :check_end]` | `src/QR.rb.gen.rb` :6–10 |
| 钩子剥离 | 写文件前 `s = s.gsub(/check\[...|,:check_end\]/, "")` 剥掉 `check` 包装，只留被检查的源码 | `src/QR.rb.gen.rb` :23–24 |
| 重放自检 | `run_check` 按 `GenSteps` 重放整条链，`raise if step.name != name`，并调用 `step.check.call(prev)` | `src/QR.rb.gen.rb` :12–20、:138 |
| 代表模板 | `class Rust` :1760（`E[PREV]`）；`class Scala` :1740（`f(PREV,196)`）；`class Promela` :121；`class Pascal` :248 | `src/code-gen.rb` |
| 代表 check | PostScript :150（`PARENS` 括号配平）、Promela :130（`prev.end_with?(?#)`）、Scala :1756（JVM 常量池 ≤ 65,535 B）、`Python→R→Ratfor→rc→REXX` :117（仅 ASCII）、Pascal :256（`/['\n]/`）、Parser3 :269（`[$^]` 与 `\r`） | `src/code-gen.rb` |
| 第一道压缩 | `ABBREV` 12 项（:54）：键 ~ 空格、&#96; 反斜杠、K print、J #{、Y &#96; 反引号、H in、^ ~maH()、X ]}、Z .gsub、G write、U JE[、! for；运行时用 ``gsub(/[!GHJKUXYZ^`~]/) { 还原表[$&.ord % 86 % 20] }``（`n=86, m=20`） | `src/QR.rb.gen.rb` :54 |
| 第二道压缩 | `rp = ->s,r{...}` 朴素 Re-Pair 字节对压缩 | `src/code-gen.rb` :76 |
| 第三道压缩 | `uroboros.txt` 59×211 模板扩成 61×223 网格：9,888 个 `#` 洞塞代码、3,715 个空格、61 个换行；9,888 + 3,715 + 61 = 13,664 B | `src/uroboros.txt` + `QR.rb` |
| 中间程序大小 | 最大 `QR.ook` 4,694,210 B；`QR.sq` 4,488,836；`QR.spl` 3,448,496；`QR.mid` 3,296,978；`QR.rs` 1,159,912；最后 `QR.rb` 13,664 B | `video/nested-dolls/spoiler-tree.json` |

插入一种语言的真实做法（影片第 02、04 章）：写一个 `class X < CodeGen`（`File` / `Cmd` / `Code` 里留 `PREV`，按需写 `check(prev)`）→ 放进 `CodeGen::List` / `GenSteps` 顺序里 → 重新 `inject` 折叠（90 → 91 段）并 `run_check` → 重跑 `ABBREV` / `rp` / `uroboros.txt` 挖洞写回新的 `QR.rb`。环从 128 棒变 129 棒，最后一棒仍打印回 `QR.rb`。

## 3. 章节与分镜（5 章，右上章节标签 + 5 段进度条）

| 章 | 时间 | 标题 | 画面与台词要点 |
| --- | --- | --- | --- |
| 序 | 0:00–0:20 | 一个文件咬回自己 | 0.25–5.6 s 真实文件卡：`REAL FILE · QR.rb`、`13,664 字节 · 61 行 · 223 列 · sha256 01424c50ff47`、前两行代码（高亮 `eval$s=%q(eval(%w(`）、3 个标注（61 行 × 223 列 / 最后一棒打印回 QR.rb / 本机无 Ruby · 源码阅读）；5.6–11.4 s 落题《在自打印里插进一种语言》；11.4–19.8 s 128 点环推进，中心显示真实 `STEP nnn / 128`、`from → to`、`target · size B`（第 1 棒 Ruby → Rust · QR.rs · 1,159,912 B；末棒 REXX → Ruby · QR.rb · 13,664 B） |
| 01 | 0:20–1:16 | 环是套出来的 | c11（20–37）：`src/code-gen.rb:1760 class Rust` 真模板（6 行，高亮 `PREV` / `E[PREV]`）与 `class Scala` :1740 节选（10 行，`f(PREV,196)`）；底部真实链卡 `QR.rb → QR.rs → QR.scala → QR.scm → … → QR.rexx → QR2.rb`。c12（37–55）：`src/QR.rb.gen.rb:6–10` 的 `inject` 折叠 5 行与 4 条说明；右侧“最外 4 层示意”（Rust → Scala → Scheme → Scilab 由内向外出现）与“已折叠 n / 90 段模板”计数 + 种子盒 `eval$s=%q(#$s)`。c13（55–76）：:9 钩子行、:23–24 剥离、:138 调用；右侧 `run_check` 函数体（:12–20，高亮 `raise if step.name != name` 与 `step.check.call(prev)`） |
| 02 | 1:16–2:22 | 插入一种语言 | c21（76–96）：左侧结构骨架 `class X < CodeGen` / `File` / `Cmd` / `Code = %q(... #{E[PREV]} ...)` / `def check(prev)` / `raise unless ...`；右上 `self.inherited` :17 与 `GenSteps` :1777；右下真实 `class Pascal` 筛选行与“插入位置 = 类在 `CodeGen::List` 里的顺序，不按年份”。c22（96–119）：左侧 inject 与 4 条插入说明；右侧 A 外框 → X 盒（`check["X",B,:check_end]`）→ B 盒（下一棒全文），说明位置任意、只是多折叠一层。c23（119–142）：2×3 六门 check 卡（真实代码 + 文件行号 + 中文规则，依次 120.2 + i×2 s 出现）；底部横幅“check 不过 → raise：生成失败，不会写出这一版 QR.rb。”与“这 6 门只是 90 段模板里的例子；每门语言都可以有自己的 check。” |
| 03 | 2:22–3:14 | 塞进 13.7 KB | c31（142–160）：中间程序大小条形图（`QR.ook` 4.69 MB → `QR.sq` 4.49 MB → `QR.spl` 3.45 MB → `QR.rb` 13.7 KB，对数宽度）；右侧三道工序 `ABBREV`（QR.rb.gen.rb :54） / Re-Pair `rp`（code-gen.rb :76） / `uroboros.txt` 挖洞（QR.rb.gen.rb :108）。c32（160–178）：12 项 `ABBREV` 表（键 → 序列 → 展开表达式，真实行号）与公式 ``gsub(/[!GHJKUXYZ^`~]/) { [16 槽还原表][ $&.ord % 86 % 20 ] }``（键集由数据动态拼出）+ 4 条说明。c33（178–194）：真实 61×223 洞阵图逐格填充；右侧账本三卡（9,888 洞 / 3,715 空格 / 61 换行）、等式 `9,888 + 3,715 + 61 = 13,664 B`、`61 行 × 223 列 = 13,603 格 + 61 个换行`、`QR.rb · sha256 01424c50ff47 · 一个环，也是一条咬住自己的蛇` |
| 04 | 3:14–3:48 | 咬回自己 | c41（194–214）：四步卡（1 写模板 / 2 过 check / 3 再折叠 90 → 91 段 / 4 再压缩）；129 点环示意（在 A → B 间插入 X）与“A → X → B：位置任意”“最后一棒仍打印回 QR.rb，环照样闭合。”；右侧 4 条要点（插入不是加名单一行；原版 128 种语言 = 91 个 CodeGen 子类；体积会重新计算；运行方式没有变）。c42（214–228）：片尾标题/副题、`Based on mame/quine-relay`、`github.com/mame/quine-relay`、`MIT License · Yusuke Endoh (@mametter), @hirekoke`、源码阅读声明 |

## 4. 逐句字幕（23 条，唯一时间源在 `extract-data.mjs` 的 `SUBS`）

| # | 时间 | 中文主字幕 | 对应画面 |
| --- | --- | --- | --- |
| 1 | 0:00.4–0:04.9 | 一个 13.7 KB 的 Ruby 文件，打印出 128 种语言的接力环。 | 真实文件卡 |
| 2 | 0:05.3–0:10.9 | 《在自打印里插进一种语言》——回到原版 QR.rb。 | 落题 |
| 3 | 0:11.4–0:19.5 | 128 棒首尾相接，最后一棒打印回逐字节相同的 QR.rb。 | 128 点环推进 |
| 4 | 0:20.5–0:28.4 | 原版里，每一棒都是一个 CodeGen 子类：一段带 PREV 洞的模板。 | Rust / Scala 模板 |
| 5 | 0:28.9–0:36.5 | 把下一棒源码填进 PREV 并转义，就得到这一棒打印下一棒的程序。 | 模板脚注 + 链卡 |
| 6 | 0:37.2–0:45.9 | 90 段模板由内向外套起来：inject 从自引用种子开始，一层层包上去。 | inject 折叠 + 嵌套动画 |
| 7 | 0:46.4–0:54.9 | 种子引用外层自己的正文 $s；最内层打印的就是 QR.rb 本身。 | 种子 + 嵌套完成 |
| 8 | 0:55.4–1:05.9 | 生成的每一层都套着 check[...] 钩子：生成时检查下一棒能否放进这门语言。 | 钩子行 + run_check |
| 9 | 1:06.4–1:15.5 | 钩子随后被剥掉；run_check 再把整条链重放一遍，确认每一棒都合法。 | strip + run_check 调用 |
| 10 | 1:16.5–1:26.2 | 想往环里插一种语言？原版的做法：写一个 CodeGen 子类。 | 结构骨架 + inherited |
| 11 | 1:26.7–1:36.0 | File、Cmd、Code：Code 里留一个 PREV，就是下一棒被装进来的位置。 | 结构骨架 + Pascal 类 |
| 12 | 1:36.5–1:46.8 | inject 再折叠一次：新的层把上一棒源码放进带 check 钩子的 PREV 洞。 | inject + A/X/B 图 |
| 13 | 1:47.3–1:58.8 | 插入位置由 CodeGen 子类的顺序决定；GenSteps 就是整条链的模板表。 | A/X/B 图 + 说明 |
| 14 | 1:59.3–2:10.8 | 每门语言都有自己的 check：括号、结尾字符、常量池、ASCII、引号…… | 六门 check 卡 |
| 15 | 2:11.3–2:21.5 | check 不过就 raise：新语言想插进来，先得让下一棒全文过这一关。 | 六门 check 卡 + 横幅 |
| 16 | 2:22.5–2:31.9 | 128 棒套完，中间程序最大的有 4.69 MB；最后的 QR.rb 只剩 13,664 字节。 | 大小条形图 + 三道工序 |
| 17 | 2:32.4–2:43.9 | 第一道压缩：ABBREV 把 12 个高频片段换成单字符，运行时用 ord % 86 % 20 还原。 | ABBREV 表 + 公式 |
| 18 | 2:44.4–2:55.9 | 第二道：rp 做 Re-Pair 字节对压缩；第三道：按 uroboros.txt 的 # 洞把代码切碎。 | 公式说明 + 洞阵图开始 |
| 19 | 2:56.4–3:08.0 | 59×211 的模板扩成 61×223：9,888 个洞塞代码，3,715 个空格，再加 61 个换行。 | 洞阵图 + 账本 |
| 20 | 3:08.5–3:13.6 | 9,888 + 3,715 + 61 = 13,664 字节：版面本身就是程序。 | 等式与结语 |
| 21 | 3:14.5–3:25.0 | 插入一种语言，就是多写一段模板、多过一道 check，再重新折叠与压缩。 | 四步卡 |
| 22 | 3:25.5–3:35.8 | 128 变成 129 棒，最后一棒仍打印回 QR.rb：环照样闭合。 | 129 点环 + 4 条要点 |
| 23 | 3:36.3–3:47.4 | Based on mame/quine-relay：本机无 Ruby，数字与片段读自仓库，未运行 128 步。 | 片尾署名 |

英文字幕行与中文一起写入 `data.js` 与 `out/insert-language.srt`；字幕时间不重叠、均在 228 s 内，由 `extract-data.mjs` 断言。

## 5. 诚实边界

- **源码阅读，不是运行结果**：本机没有 Ruby（也没有那 128 种语言的完整运行环境），`QR.rb` 的 128 步没有在本机运行；片中所有数字、模板、check 代码与片段都直接读自本仓库文件并带文件路径与行号，片尾与片头均标注“本机无 Ruby · 源码阅读”。
- **只举代表**：模板只展示 Rust / Scala / Promela / Pascal 等代表；check 只展示 6 门（90 段模板里的例子），不是全部；中间程序大小来自 `video/nested-dolls/spoiler-tree.json` 快照。
- **行尾差异注记**：`QR.rb` 以 git LF 规范内容计 13,664 B / 61 行 / 223 列 / sha256 前缀 `01424c50ff47`；Windows CRLF 工作区副本是 13,725 B（每行多一个 CR，共 +61 B），脚本统一归一化为 LF 后断言 13,664，不把 CRLF 当作亮点。
- **不涉及旧的自造演示**：前几版的共享表 Q 演示、无 Q 原型、Chrono-Relay 年代链与“四方案对比”已被否定，不进入本片、不在站点主叙事中出现；相关文件保留为历史归档并标注非原版机制（见 `plans/q-table-necessity.md` 与 `demo/*/README.md` 顶部说明）。

## 6. 常用命令

```sh
node video/insert-language/extract-data.mjs
node video/insert-language/render.mjs --stills 2,8,20.2,30,45,51,85,96,119,125,135,160,178,200,210,227
node site/build.mjs                            # 站点构建（含 scenes/insert-language/）
# node video/insert-language/render.mjs       # 完整 MP4（26 MB 左右）；当前阶段不导出，需要时再跑
```

## 7. 字幕与交互

- `extract-data.mjs` 内 `SUBS` 为唯一时间源（`t0`/`t1`、中文主字幕、英文术语行），共 23 条，写入 `data.js` 与 `out/insert-language.srt`；画面中文主字幕 40px（超宽自动缩小或折两行 + 英文行），时间重叠与越界校验在 `extract-data.mjs` 中断言。
- 场景页支持空格暂停/继续、←/→ 逐帧、拖动进度条定位（`?export=1` 隐藏 UI 供导出）。

## 8. 版本说明

- 260 秒 Q 表四方案版（第三版）及更早的 190 秒《128 层套娃》均保留在 git 历史与 `video/nested-dolls/` 归档中；本版为 **原版机制版**（228 秒 / 5 章 / 23 条字幕 / 6,840 帧），是视频 2 的当前主线。
