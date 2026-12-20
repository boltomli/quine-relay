# 下一个按年代排列的小 Demo 规划（Chrono-Relay 2）

> **已实现 MVP（2026-12-20 更新）。** 对应《128 层套娃》结尾预告「下一步：年代重排 · 换介质接力 / 敬请期待」。
> 基准代码库：**`boltomli/quine-relay` 的 `plan/videos-and-remix` 分支**（上游 `mame/quine-relay`，MIT License）；自视频 03 起以该分支为基准。
> 按最新反馈：**唯一实际实现改为不带共享表 Q 的 Q-free 闭环**——`demo/chrono-relay/run-qfree.mjs` 实测 12/12 逐字节闭合且第二圈一致（JS `f.toString()` 自打印生成器 3,243 B + 11 层字面包装，源码合计 59,131 B）；C/C++ 分别用 `gcc`/`g++`。共享表 Q 实现脚本已移除；A 共享表 Q / C 纯字面嵌套 / D 原版 `QR.rb` / E 自读文件只作为方案对比表内容出现在文档与分镜中。视频分镜在 `video/chrono-relay/`（130 秒 / 7 章 / 26 条字幕：前导视频 02+《在自打印里插进一种语言》→ A–E 方案对比 → Q-free 机制与实测，HTML 可播，成片已导出带配乐版，未发布），已接入 `site/`。
> 下文保留规划与候选池记录；其中「10 棒含 Swift」为原始规划，已被本轮 12 棒 MVP 取代。目录已重新整理：`demo/chrono-relay/` 现为合并后的唯一实现，早期 5 语言插入原型（C 1972 → Bash 1989 → Java 1995 → JavaScript 1995 → Go 2009）与 `demo/qfree-ring/` 已清理；插入实验（1 棒自打印逐次插入 + 非闭合边对照）并入新 demo。`QR.rb` 及任何生成物未改动。

## 1. 目标与边界

- **一句话**：用 12 种跨年代语言组成真正可运行的闭环——每种语言打印下一棒完整源码，最后一棒打印回第一棒；所有棒按首次出现年份排序，跑完得到一张「环形编程史」实测表。
- **可运行**：每一步真实执行，stdout 与下一棒源码逐字节比较；最后一棒与第一棒闭合；再跑第二圈验证稳定。任何一跳不一致退出码 1。
- **可读**：每个程序几百行以内，纯 ASCII + LF，源码直接能读；不追求 13 KB 压缩。
- **机制主线（Q-free，无共享表）**：唯一的 JavaScript 用 `f.toString()` 自打印生成器，其余 11 种语言是纯字面包装器（外壳 + 下一棒完整源码）；没有共享表 Q。明确标注这是**玩法 demo**路线，不冒充原版 `QR.rb` 的嵌套 + 压缩机制。
- **方案对比表（只进文档与分镜，不进实际实现）**：

| 方案 | 做法 | 规模 / 代价 | 闭环 | 定位 |
| --- | --- | --- | --- | --- |
| A 共享表 Q | 12 棒共用 hex 模板表 Q，按索引取下一棒模板 | 源码 111,826 B + 表 8,947 B | 12/12 闭合（历史） | 历史对照，demo 已移除 |
| **B Q-free** | JS `f.toString()` 自打印生成器 + 11 层字面包装 | 源码 59,131 B（3,243–6,961 B） | 12/12 + 第二圈 | **唯一实现 · 视频主线** |
| C 纯字面嵌套 | 每层把下一棒源码原样包进字符串 | 外层严格大于内层 | 无法闭环 | 仅对比表 |
| D 原版 `QR.rb` | CodeGen / `PREV` 洞 + `inject` + 自引用种子 + 压缩 | 128 棒 13,664 B | 128 棒闭合 | 原版（源码阅读，未运行） |
| E 自读源文件 | 执行时打开自己的源文件原样输出 | 依赖外部文件 | 非 quine | 排除 |
- **可选第二层**：若要「原版机制味」的年代重排，需重写 `CodeGen` 风格的 PREV 模板 + check 钩子 + 压缩流程，工程量高，放到独立 Phase 2 再评估，不阻塞小 demo。
- **「换介质」作为加分项**：在纯文本闭环之外，优先挑 1 个现成工具链的介质语言做彩蛋（PostScript / XSLT；Piet PNG、Ook!、Whitespace、Shakespeare 等需要额外解释器，放更后）。
- **年份口径**：统一采用「首次公开发布 / 首次出现年份」，同年内按发布先后排；**文中所有年份都是规划初值，实施前必须逐条用权威来源核实并把链接写进 `langs.mjs` / README**（沿用旧 demo 的 `年份口径与来源` 表）。

### 1.1 关键版本要不要拆成多棒？

**结论：MVP 每个语言只保留一棒，不按版本重复。** 版本差异记在语言元数据与画面注记里，不改变排序用的「首次出现年」。

- 排序口径是「语言首次出现年」：Python 1991、Perl 1987；若改用 Python 3（2008）或 Perl 5（1994）作节点，节点会被挪到别的年代，和相邻语言错位；同一语言放两棒也会把「语言环」变成「版本环」，叙事不纯。
- 版本之间模板差异很大：Python 2 的 `print` 语句与 bytes 处理和 Python 3 不同；Perl 5 与 Perl 6 / Raku 已经是不同语言（Raku 2019 年改名）；Ruby 1.8 / 2.x / 3.x、Node 0.x / 26 也一样——加一个版本等于再写一套模板，且旧版本工具链准备麻烦（需要多版本管理器或容器）。
- MVP 每个语言只准备一套现代工具版本：Python 3.9.6、Perl 5.34.1、Ruby 2.6.10、Node 26；旧版本不纳入，也不为此引入多版本管理器。
- 建议每个语言记录三个字段：`firstYear`（排序、需权威来源核实）、`runtime`（实际跑模板的解释器/编译器版本，例如 Python 3.9.6、Perl 5.34.1、Ruby 2.6.10）、`milestones`（关键版本年份，画在年代轴/README 上，不参与排序）。

| 语言 | 首次出现（待核实） | 关键版本（约） | 执行命令 / 版本 | 备注 |
| --- | --- | --- | --- | --- |
| Python | 1991（0.9.0） | 1.0 1994 / 2.0 2000 / 3.0 2008 | 3.9.6 | 2→3 语法不兼容；模板只写 3.x |
| Perl | 1987（1.0） | Perl 5 1994 / Perl 6 2015→Raku 2019 | Perl 5.34.1 | Perl 6 / Raku 是另一门语言，不当作 Perl 版本 |
| Ruby | 1995（0.95） | 1.0 1996 / 2.0 2013 / 3.0 2020 | 2.6.10 | 与 QR.rb 同语言 |
| Java | 1995 | JDK 1.0 1996 / 5 2004 / 8 2014 / 21 2023 | 未装 | 若加 Java 用现代 JDK；旧 JDK 需容器 |
| JavaScript | 1995 | ES1 1997 / ES5 2009 / ES6 2015 | `node` 26.15.1 | 用现代 Node 即可 |
| C | 1972 | K&R 1978 / C89 / C99 / C11 | `gcc`（C11） | — |
| Go | 2009 | 1.0 2012 | 1.27.5 | — |
| Rust | 2010 | 1.0 2015 | 1.100.1 | 首次出现 2010、稳定 1.0 2015 |
| TypeScript | 2012 | 1.0 2014 / 5.x | Node 26（原生 strip types） | 已入 12 棒 MVP，作为独立一棒 |
| Swift | 2014 | 1.0 2014 / 5 2019 / 6 2024 | 6.4.4 | 已实测可编译并写字节；按反馈本阶段暂不进 MVP |
| Zig | 2016 | 0.15.2 | 0.15.2 | API 变动快，模板锁定该版本 |

**可选的「版本轴」另案**：若以后真想做版本迁移主题，另开一个「Version Relay」小 demo，用容器/多版本管理器跑 Python 2.7→3.x、Ruby 1.8→3.x、Node 0.x→26、Java 8→21 等；不要混进这个按年代排列的语言环 MVP。

## 2. 推荐语言清单

### 2.1 年代环 MVP（12 棒，已实现于 `demo/chrono-relay/`）

按最新要求**先不要 Swift**，纳入 C++（1985）、JavaScript（1995）、TypeScript（2012）；`run-qfree.mjs` 直接调用下表的执行命令。

| 年份（待核实） | 语言 | 执行命令 / 版本 | 在环里的角色 / 趣味点 | 模板要点与风险 |
| --- | --- | --- | --- | --- |
| 1972 | C | `gcc`（C11） | 系统语言起点；hex 解码 + `fwrite`（旧 demo 已有） | 旧 `cTemplate` 用了 Windows 的 `<io.h>` / `_setmode`，新 demo 已按 POSIX 重写 |
| 1977 | AWK | `awk`（BSD awk，20200816） | 文本处理老将；`BEGIN{...}`、`printf "%c"` 逐字节输出 | BSD awk 不支持 gawk 扩展；数组 1-based，segment 索引需 +1 |
| 1985 | C++ | `g++`（C++17） | C 的现代继任者；`std::string` + `std::fwrite` | 无外部依赖；模板与 C 同构，保持 C++11 兼容写法 |
| 1987 | Perl 5 | `perl` 5.34.1 | 实用主义脚本；`pack("H*", $hex)` 一行还原 | `binmode STDOUT` 确保按字节输出 |
| 1989 | Bash | `bash` 3.2.57 | shell 元老；`${q//|/ }` 拆表 + `printf '%b'` | Bash 3.2 没有关联数组等新特性；已在 Bash 3.2 实测 |
| 1991 | Python 3 | `python3` 3.9.6 | 易读脚本；`bytes.fromhex` + `sys.stdout.buffer.write` | 系统 Python 3.9，模板保持 3.8+ 兼容；避免 `print` 自动换行 |
| 1995 | JavaScript | `node` v26.15.1 | 浏览器/Node 脚本；手写 hex 解码 + `process.stdout.write(Buffer.from(...))` | 无需 npm 依赖；Node 26 直接运行 `.js` |
| 1995 | Ruby | `ruby` 2.6.10 | 与原版 QR.rb 同语言；`[hex].pack("H*")` | 2.6 语法兼容；`ruby QR.rb` 可输出 1,159,912 B（与 `QR.rs` 大小一致） |
| 2009 | Go | `go` 1.27.5 | 现代编译型；`encoding/hex` + `strings.Split`（旧 demo 已有） | 首编略慢（1–2 s 级）；`os.Stdout.Write` 无额外换行 |
| 2010 | Rust | `rustc` 1.100.1 | 现代系统语言；手写 hex 解码 + `stdout().write_all` | 编译 1–2 s，无外部 crate；Rust 首次出现 2010、1.0 发布于 2015，年份口径需注明 |
| 2012 | TypeScript | `node` v26.15.1（原生 type stripping） | 现代 JS 变体；模板为纯 TS 语法，无类型体操 | 无需 `tsc` / npm，直接 `node file.ts` 执行；无额外换行写 `process.stdout.write` |
| 2016 | Zig | `zig` 0.15.2 | 现代系统/手动内存管理；`std.posix.write` 循环写 fd 1 | 0.15 API 变动大（`std.io` 新旧差异），`try` 写会报 value ignored，需显式丢弃/循环；锁定版本 |

已实现闭环顺序（`demo/chrono-relay/langs.mjs` 的 `RING`）：`C 1972 → AWK 1977 → C++ 1985 → Perl 5 1987 → Bash 1989 → Python 3 1991 → JavaScript 1995 → Ruby 1995 → Go 2009 → Rust 2010 → TypeScript 2012 → Zig 2016 → C`（覆盖 1972–2016；1995 年 JavaScript 5 月发布，排在同年的 Ruby 12 月之前）。

实测（2026-12-20）：唯一实现 Q-free 环（JS `f.toString()` 自打印生成器 3,243 B + 11 层字面包装）12/12 逐字节闭合且第二圈一致，源码合计 59,131 B（3,243–6,961 B），约 3 s；历史共享表 Q 对照数据仅保留在对比表与 `plans/q-table-necessity.md`（12 阶段 `1,199 → 8,947 B`，源码合计 111,826 B + 表 8,947 B）。
已落地文件：`demo/chrono-relay/{langs,qfree,run-qfree,doctor}.mjs`、`README.md`；视频分镜 `video/chrono-relay/{index.html,extract-data.mjs,trim-snapshot.mjs,run-snapshot.json,render.mjs,music.mjs,script.md}`（130 s / 7 章 / 26 字幕，含视频 02+ 前导与方案对比）；站点 `site/` 已加入 `scenes/chrono-relay` 与视频 03 条目。
其他候选（未入 MVP）：1988 Tcl（tclsh 8.5，无 `binary encode`，需 `format %c` 循环）；Swift 2014 已实测可编译写字节，但按反馈本阶段暂不使用。

### 2.2 扩展主环（+3 棒 = 13 棒闭环，推荐目标）

| 年份（待核实） | 语言 | 可用性 | 获取方式 | 趣味点 / 备注 |
| --- | --- | --- | --- | --- |
| 1958 | Lisp（Common Lisp / SBCL） | 未装 | `brew install sbcl`（brew 可查） | 最早的高级语言与括号美学；`write-string` / `parse-integer`；注意引号与列表转义。年份按 Lisp 1958 记，实现用 SBCL/Common Lisp，需在 README 注明 |
| 1984（约） | PostScript | **已装** Ghostscript 10.08.1（`gs`） | 无需安装 | **换介质彩蛋**：页面描述语言。`gs -q -dNODISPLAY -dBATCH file.ps` 可用；需先验证 hex string 转字节后用 `print` 能否逐字节、无附加换行输出 |
| 1993 | Lua | 未装 | `brew install lua`（小体积） | 轻量嵌入式脚本；`gsub("%x%x", ...)` 解码、`io.write` 输出 |

最终 13 棒候选（按反馈去掉 Swift，换成已在环里的 C++ 1985）：`Lisp 1958 → C 1972 → AWK 1977 → PostScript 1984 → C++ 1985 → Perl 5 1987 → Bash 1989 → Python 3 1991 → Lua 1993 → Ruby 1995 → Go 2009 → Rust 2010 → Zig 2016 → 回到 Lisp`。
这样 1950s / 70s / 80s / 90s / 2000s–2010s 每段都有记忆点，只有 2 个新增包（sbcl、lua），其余沿用现有命令。若想保留旧 demo 的 Java / JavaScript 记忆点，可用 Java（`brew install openjdk`）替换 Zig 或作为第 14 棒可选分支。

### 2.3 更新的语言候选（2010s / 2020s）

**已入 MVP**：C++ 1985、JavaScript 1995、TypeScript 2012（Node 26 原生 type stripping）、Zig 2016。Swift 2014 可编译写字节，但按反馈本阶段暂不使用。TypeScript/Node 的启动开销比编译型小，模板只是纯 TS 语法，不含类型体操。

**一条 brew 可装、需先做小原型验证（未装）**：

| 语言 | 约年份 | brew 公式（已确认存在） | 备注 |
| --- | --- | --- | --- |
| Odin | 2016 | `odin` | 现代系统语言，语法接近 C/Go，适合做新语言代表 |
| V | 2019 | `v` / `vlang` | 编译快、语法简洁，生态小但好玩 |
| Gleam | 2020 | `gleam` | 类型安全、编译到 Erlang/JS；需确认安装体积与运行目标 |
| Deno | 2018（运行时） | `deno` | TypeScript/JavaScript 新运行时，不是新语言 |
| Kotlin | 2011 | `kotlin` | 需 JDK（`openjdk`），JVM 家族选一 |
| Julia | 2012 | `julia` | 科学计算，启动较慢 |
| Crystal | 2014 | `crystal` | Ruby 语法 + 静态编译 |
| Nim | 2008 | `nim` | 静态编译、类 Python 语法 |
| Elixir | 2011 | `elixir` | 需 Erlang（`erlang`），并发/函数式代表 |
| Koka / Unison / Vale / Garnet | 2014–2020（待核实） | `koka` / `unison` / `vale` / `garnet` | 研究/实验性语言，生态与模板成本高，暂不推荐进 MVP |

建议：**MVP 已定稿为 12 棒（不含 Swift）**；如果要加入更新的语言，优先试 Odin（2016，编译型，和现有工具的调用方式最接近）或 V（2019，语法最轻），先用一个小原型确认能无换行写字节再放进环。Gleam 可以放到下一季「换介质/多范式」再考虑。

### 2.4 更大候选池（一句话评估）

| 语言 / 类别 | 约年份（待核实） | 现状 | 获取 / 备注 |
| --- | --- | --- | --- |
| C++ | 1985 | 已入 MVP（`g++`） | 与 C 太接近，可作替补 |
| sed | 1974 | 已装 BSD sed | 命令行经典；无内置 hex 解码，共享表方案需另想办法（拟 skips / 介质化） |
| Tcl | 1988 | 已装 8.5 | 可加；8.5 无 `binary encode/decode`，用 `format %c` 扫 hex |
| Java | 1995 | 未装（`/usr/bin/java` 只是 stub） | `brew install openjdk`；旧 demo 已用 Java，需 JDK |
| JavaScript | 1995 | 已装 node 26 / bun 1.5 | 旧 demo 已用；可作替补 |
| PHP | 1995 | 未装 | `brew install php`；一条命令 |
| Lua | 1993 | 未装 | `brew install lua`（已入主环） |
| Lisp / SBCL | 1958 | 未装 | `brew install sbcl`（已入主环） |
| Scheme / Guile / Chicken / Racket | 1975 起 | 未装 | `brew install guile` / `chicken` / `racket`；括号语言重复，选一即可 |
| Prolog | 1972 | 未装 | `brew install swi-prolog`；逻辑式代表，有趣但模板调试成本中等 |
| Forth | 1970 | 未装 | `brew install gforth`；栈式语言，非常有趣，输出字节控制需验证 |
| Pascal | 1970 | 未装 | `brew install fpc`；经典教学语言 |
| COBOL | 1959 | 未装 | `brew install gnucobol`；固定列格式，模板繁琐，适合只看不跑/容器 |
| Fortran | 1957 | 未装 | gfortran 需 `brew install gcc`（体积大）；适合放 Docker/UTM 容器里 |
| Erlang / Elixir | 1986 / 2011 | 未装 | `brew install erlang` / `elixir`（Elixir 依赖 Erlang）；虚拟机较慢 |
| Haskell | 1990 | 未装 | `brew install ghc`（体积大）；函数式代表，适合可选 |
| OCaml | 1996 | 未装 | `brew install ocaml`；西语系，可选 |
| R | 1993 | 未装 | `brew install r`；统计语言，`cat` 可输出文本 |
| Julia | 2012 | 未装 | `brew install julia`；启动慢，可选 |
| Kotlin / Scala / Clojure / Groovy | 2003–2011 | 未装 | 均需 JDK（`openjdk` + 各自 brew formula）；JVM 家族选一即可，勿全塞 |
| TypeScript | 2012 | 已入 MVP（`node` 原生 type stripping） | 可作 JavaScript 的现代变体 |
| Crystal / Nim | 2014 / 2008 | 未装 | `brew install crystal` / `nim`；现代编译候选，选一 |
| Zig | 2016 | 已装 0.15.2 | API 变动较大，模板要锁版本 |
| PostScript | 1984（约） | 已装 `gs` 10.08.1 | 换介质首选（已入主环） |
| XSLT 1.0 | 1999 | 已装 `xsltproc` | 换介质候选（xml → text）；纯 XSLT 无 hex 解码，模板设计成本中等 |
| XSLT / SVG / TeX / Makefile / CMake | — | TeX、ImageMagick、make/cmake、Ghostscript 均已装 | 介质/文档类，适合第二季玩「换介质接力」时再展开 |
| Piet、Ook!、Whitespace、Shakespeare、Chef、Brainfuck、Befunge、INTERCAL、LOLCODE、Unlambda 等 | — | 未装解释器 | 需要仓库 `Dockerfile`（Ubuntu 26.04）或 `vendor/` 里构建，视觉奇观强、环境成本高，放「介质/奇观」阶段或 Docker/UTM 里做 |

> 说明：公式名以 `brew search` 结果为准；上表「未装」项多数已确认 brew 有 formula（`openjdk`、`lua`、`php`、`sbcl`、`guile`、`chicken`、`racket`、`swi-prolog`、`gforth`、`gnucobol`、`fpc`、`gnuplot`、`r`、`ghc`、`ocaml`、`clojure`、`kotlin`、`scala`、`groovy`、`dotnet`、`erlang`、`elixir`、`crystal`、`nim`、`julia`、`pike`、`slang`、`vala`、`asymptote`、`libxslt`、`gawk`、`gnu-sed` 等）。使用前仍以 `brew info <formula>` 为准。

## 3. 实现结构建议（下一轮若开工）

- **目录**：`demo/chrono-relay/`（唯一的 demo 目录；旧 5 语言原型与旧 `demo/qfree-ring/` 目录已清理，Q-free 对照现由 `qfree.mjs` + `run-qfree.mjs` 提供），生成物 `steps/`、`run/` 继续被 `.gitignore` 忽略（已有 `/demo/*/steps/` 与 `/demo/*/run/` 规则）。
- **文件**：
  - `langs.mjs`：语言元数据（`key / name / year / file / tool`）、`RING`、`byKey()`。
  - `qfree.mjs` + `run-qfree.mjs`：唯一实现 Q-free 环（JS 自打印端点 + 11 种字面包装器），逐跳校验 + 第二圈并写 `run/qfree/report-qfree.json`。
  - `doctor.mjs`：检查所需命令/版本，缺失时打印提示；不自动安装。
  - `README.md`：语言表、年份来源链接、运行方式、方案对比表与诚实边界（非原版机制）。
- **阶段划分**：
  1. **M0（已完成，2026-12-20）**：12 棒年代环（§2.1，不含 Swift；含 C++ / JavaScript / TypeScript / Zig）+ Q-free 对照环，全闭合 + 第二圈 + 非闭合边对照实测通过；视频分镜 `video/chrono-relay/` 已可播并接入站点。
  2. **M1**：加 Lisp、Lua（2 条 brew：sbcl + lua）→ 13 棒（可并入本轮 12 棒）。
  3. **M2**：PostScript 换介质彩蛋（先用一个小原型验证 `gs` 的逐字节 stdout，再决定是否入环）。
  4. **M3（可选）**：从 Odin / V / Gleam 中选一个更新语言（需 brew）；或 XSLT / gnuplot / Piet（需容器）等。
- **技术约定**：
  - 所有生成源码纯 ASCII（0x20–0x7E）+ LF 结尾，由 `buildQfreeGenerator()` 断言；
  - 每个程序用自己语言的「二进制/无额外换行」写法输出，避免语言自动加换行；
  - 模板里的 `next` 索引按环顺序计算，与旧 demo 相同（`2*next` 与 `2*next+1`）；
  - 年份、源码大小、sha256、耗时写入报告，方便做图/视频素材；
  - 早期原型的 C 模板是 Windows 版（`<io.h>`、`_setmode`），新实现已按 POSIX（`gcc` + `fwrite`）重写；旧原型已清理，需要对照时查 git 历史。

## 4. 执行命令与工具版本

MVP 只依赖以下命令；`doctor.mjs` 会逐个检查存在性并打印版本，缺失时只提示、不自动安装。

| 环内用途 | 执行命令 | 版本 |
| --- | --- | --- |
| C / C++ | `gcc`（C11）/ `g++`（C++17） | 21.0.0（Clang 前端） |
| AWK / Perl 5 / Bash | `awk`（BSD awk）/ `perl` / `bash` | 20200816 / 5.34.1 / 3.2.57 |
| Python 3 / JavaScript / TypeScript | `python3` / `node` / `node` | 3.9.6 / 26.15.1 |
| Ruby / Go / Rust / Zig | `ruby` / `go` / `rustc` / `zig` | 2.6.10 / 1.27.5 / 1.100.1 / 0.15.2 |

写模板时按较旧版本兼容：Bash 3.2 不带关联数组，BSD awk 不带 gawk 扩展，Python 3.9，Ruby 2.6，Zig 0.15.2；TypeScript 直接用 `node` 运行（原生 type stripping，无需 `tsc` 或 npm）。

## 5. 环境管理：需要吗？怎么维护？

**结论：这个 demo 不需要完整的环境管理器。** 不用引入 mise / asdf / nix，也不用一开始就上 Brewfile 或容器；一组现成命令 + 一个 `doctor.mjs` 就够跑 12 棒 MVP（已实现）。建议把环境管理成本压到最低：

1. **按需提供命令，不预先治理**：M0 不新增任何依赖；M1 若加 Lisp、Lua，再按需提供 `sbcl`、`lua` 即可，需要可复现记录时再写安装清单。
2. **版本固定靠「报告」而不是「管理器」**：`doctor.mjs` 检查命令是否存在并打印版本；`run-qfree.mjs` 把每个语言的执行命令与耗时写进 `run/qfree/report-qfree.json`。知道哪个命令跑过、哪版跑通即可。
3. **只有做「多版本同环」时才需要多版本管理器/容器**：如果另行做 Version Relay（Python 2.7→3.x、Ruby 1.8→3.x、Java 8→21 等）再考虑多版本管理器或 Docker；当前年代环每个语言只用一套现代工具版本。
4. **重型 / 奇观语言放容器**：完整 128 步与 `vendor/` 依赖用仓库 `Dockerfile`（Ubuntu 26.04）；小 demo 10–13 棒原生运行，容器只留给 Fortran / COBOL / Octave / Piet 等。
5. **卫生与文档**：不 `sudo gem/pip install`；node 侧用 npx/local；`.DS_Store`、`._*` 加入 `.gitignore` 并清理；新 demo 的 README 写清执行命令与实测结果；旧原型的 Windows 数据只留在 `plans/q-table-necessity.md` 与 git 历史。
6. **可选加分项**：等 MVP 跑通后再加 CI（ubuntu-latest 安装核心语言跑一遍闭环）；改动工具版本后对比 `run/report.json` 的字节与 sha256。

## 6. 待拍板问题 / 下一步

已拍板并落地（2026-12-20）：
- 采用 `demo/chrono-relay/`，**唯一实际实现为 Q-free 环（无共享表 Q）**；A 共享表 Q / C 纯字面嵌套 / D 原版 `QR.rb` / E 自读文件只作为对比表内容出现在文档与分镜中。旧 5 语言原型与 `demo/qfree-ring/` 已清理。
- MVP 定为 **12 棒 Q-free 年代环**（JS 自打印生成器 + 11 层字面包装），不含 Swift，纳入 C++ / JavaScript / TypeScript / Zig；12/12 实测闭合、第二圈一致；C/C++ 用 `gcc`/`g++`。
- MVP 不拆版本（Python 3 按 1991、Perl 5 按 1987 参与排序，执行命令统一用现代工具版本）。
- 视频分镜 `video/chrono-relay/`（130 秒 / 7 章 / 26 字幕，含视频 02+ 前导章节与方案对比章节）已完成并抽帧检查，接入站点 `site/`。

仍待办 / 待拍板：
1. **年份核实**：用权威来源逐条核实 12 个首次出现年并补链接（当前仍是规划初值；1995 年 JS 5 月早于 Ruby 12 月）。
2. **成片与发布**：视频 03 成片已导出（`video/chrono-relay/out/chrono-relay-16x9.mp4`，未入库/未发布）；在 `site/series.js` 的 `episodes[3]` 填入 `videoUrl` / `embedUrl` 即可发布。
3. **扩展环**：是否 `brew install sbcl lua` 加 Lisp 1958 / Lua 1993 成 13 棒；PostScript（`gs` 已装）先做换介质原型验证 `gs` 逐字节 stdout。
4. **更新语言**：是否再加 Odin 2016 / V 2019 / Gleam 2020 等；继续用 12 棒版也可。
5. **「年代轴环形图」静态页/海报**：可作为后续副产品（HTML/SVG），不在本轮 MVP 内。
6. **版本拆分另案**：是否另做「Version Relay」（Python 2.7→3.x、Ruby 1.8→3.x、Node 0.x→26、Java 8→21）作为独立 demo。
