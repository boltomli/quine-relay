# 下一个按年代排列的小 Demo 规划（Chrono-Relay 2）

> **已实现 MVP（2026-12-20 更新）。** 对应《128 层套娃》片尾预告「下一步：年代重排 · 换介质接力 / 敬请期待」。
> 按最新要求「以零安装为基础先做 MVP，先不要 Swift，考虑 JS/C++/TS」：`demo/chrono-relay/` 已落地 **12 棒零安装闭环**（C 1972 → AWK 1977 → C++ 1985 → Perl 5 1987 → Bash 1989 → Python 3 1991 → JavaScript 1995 → Ruby 1995 → Go 2009 → Rust 2010 → TypeScript 2012 → Zig 2016），`doctor.mjs` / `run.mjs` 实测 12/12 逐字节闭合且第二圈一致；视频分镜在 `video/chrono-relay/`（90 秒 / 5 章 / 15 条字幕，HTML 可播，成片未导出），已接入 `site/`。
> 下文保留规划与候选池记录；其中「10 棒含 Swift」为原始规划，已被本轮 12 棒零安装 MVP 取代。目录已重新整理：`demo/chrono-relay/` 现为合并后的唯一实现，早期 5 语言插入原型（C 1972 → Bash 1989 → Java 1995 → JavaScript 1995 → Go 2009）与 `demo/qfree-ring/` 已清理；插入实验（1 棒自打印逐次插入 + 非闭合边对照）并入新 demo。`QR.rb` 及任何生成物未改动。

## 1. 目标与边界

- **一句话**：用 12 种跨年代语言组成真正可运行的闭环——每种语言打印下一棒完整源码，最后一棒打印回第一棒；所有棒按首次出现年份排序，跑完得到一张「环形编程史」实测表。
- **可运行**：每一步真实执行，stdout 与下一棒源码逐字节比较；最后一棒与第一棒闭合；再跑第二圈验证稳定。任何一跳不一致退出码 1。
- **可读**：每个程序几百行以内，纯 ASCII + LF，源码直接能读；不追求 13 KB 压缩。
- **机制建议（推荐）**：沿用早期插入原型的共享表 Q（每个程序携带同一张 hex 模板表，按索引取下一棒 `pre`/`post` 并原样打印）；插入一种语言只补一对 `pre`/`post`，环结构不变。明确标注这是**玩法 demo**路线，不冒充原版 `QR.rb` 的嵌套 + 压缩机制。
- **可选第二层**：若要「原版机制味」的年代重排，需重写 `CodeGen` 风格的 PREV 模板 + check 钩子 + 压缩流程，工程量高，放到独立 Phase 2 再评估，不阻塞小 demo。
- **「换介质」作为加分项**：在纯文本闭环之外，优先挑 1 个本地已有工具链的介质语言做彩蛋（PostScript / XSLT；Piet PNG、Ook!、Whitespace、Shakespeare 等需要额外解释器，放更后）。
- **年份口径**：统一采用「首次公开发布 / 首次出现年份」，同年内按发布先后排；**文中所有年份都是规划初值，实施前必须逐条用权威来源核实并把链接写进 `langs.mjs` / README**（沿用旧 demo 的 `年份口径与来源` 表）。

### 1.1 关键版本要不要拆成多棒？

**结论：MVP 每个语言只保留一棒，不按版本重复。** 版本差异记在语言元数据与画面注记里，不改变排序用的「首次出现年」。

- 排序口径是「语言首次出现年」：Python 1991、Perl 1987；若改用 Python 3（2008）或 Perl 5（1994）作节点，节点会被挪到别的年代，和相邻语言错位；同一语言放两棒也会把「语言环」变成「版本环」，叙事不纯。
- 版本之间模板差异很大：Python 2 的 `print` 语句与 bytes 处理和 Python 3 不同；Perl 5 与 Perl 6 / Raku 已经是不同语言（Raku 2019 年改名）；Ruby 1.8 / 2.x / 3.x、Node 0.x / 26 也一样——加一个版本等于再写一套模板，且旧运行时在 arm64 macOS 上安装麻烦（需要 pyenv/rbenv/mise 或容器）。
- 本机只有一套现代运行时：Python 3.9.6、Perl 5.34.1、Ruby 2.6.10、Node 26；旧版本未装，也不建议为此引入多版本管理器。
- 建议每个语言记录三个字段：`firstYear`（排序、需权威来源核实）、`runtime`（实际跑模板的解释器/编译器版本，例如 Python 3.9.6、Perl 5.34.1、Ruby 2.6.10）、`milestones`（关键版本年份，画在年代轴/README 上，不参与排序）。

| 语言 | 首次出现（待核实） | 关键版本（约） | 本机运行时 | 备注 |
| --- | --- | --- | --- | --- |
| Python | 1991（0.9.0） | 1.0 1994 / 2.0 2000 / 3.0 2008 | 3.9.6 | 2→3 语法不兼容；模板只写 3.x |
| Perl | 1987（1.0） | Perl 5 1994 / Perl 6 2015→Raku 2019 | Perl 5.34.1 | Perl 6 / Raku 是另一门语言，不当作 Perl 版本 |
| Ruby | 1995（0.95） | 1.0 1996 / 2.0 2013 / 3.0 2020 | 2.6.10 | 与 QR.rb 同语言 |
| Java | 1995 | JDK 1.0 1996 / 5 2004 / 8 2014 / 21 2023 | 未装 | 若加 Java 用现代 JDK；旧 JDK 需容器 |
| JavaScript | 1995 | ES1 1997 / ES5 2009 / ES6 2015 | Node 26.15.1 | 用现代 Node 即可 |
| C | 1972 | K&R 1978 / C89 / C99 / C11 | clang 21.0.0 | — |
| Go | 2009 | 1.0 2012 | 1.27.5 | — |
| Rust | 2010 | 1.0 2015 | 1.100.1 | 首次出现 2010、稳定 1.0 2015 |
| TypeScript | 2012 | 1.0 2014 / 5.x | Node 26（原生 strip types） | 已入 12 棒 MVP，作为独立一棒 |
| Swift | 2014 | 1.0 2014 / 5 2019 / 6 2024 | 6.4.4 | 已实测可编译并写字节；按反馈本阶段暂不进 MVP |
| Zig | 2016 | 0.15.2（本机） | 0.15.2 | API 变动快，模板锁定本机版本 |

**可选的「版本轴」另案**：若以后真想做版本迁移主题，另开一个「Version Relay」小 demo，用容器/多版本管理器跑 Python 2.7→3.x、Ruby 1.8→3.x、Node 0.x→26、Java 8→21 等；不要混进这个按年代排列的语言环 MVP。

## 2. 推荐语言清单

### 2.1 零安装 MVP（12 棒，已实现于 `demo/chrono-relay/`）

全部已在本机安装，无需新增依赖。按最新要求**先不要 Swift**，纳入 C++（1985）、JavaScript（1995）、TypeScript（2012）。

| 年份（待核实） | 语言 | 本机可执行 / 版本 | 在环里的角色 / 趣味点 | 模板要点与风险 |
| --- | --- | --- | --- | --- |
| 1972 | C | `/usr/bin/clang` 21.0.0；`zig cc` 0.15.2 | 系统语言起点；hex 解码 + `fwrite`（旧 demo 已有） | 旧 `cTemplate` 用了 Windows 的 `<io.h>` / `_setmode`，新 demo 已按 POSIX 重写 |
| 1977 | AWK | `/usr/bin/awk`（BSD awk，20200816） | 文本处理老将；`BEGIN{...}`、`printf "%c"` 逐字节输出 | BSD awk 不支持 gawk 扩展；数组 1-based，segment 索引需 +1 |
| 1985 | C++ | `/usr/bin/clang++` 21.0.0 | C 的现代继任者；`std::string` + `std::fwrite` | 无外部依赖；模板与 C 同构，保持 C++11 兼容写法 |
| 1987 | Perl 5 | `/usr/bin/perl` 5.34.1 | 实用主义脚本；`pack("H*", $hex)` 一行还原 | `binmode STDOUT` 确保按字节输出 |
| 1989 | Bash | `/bin/bash` 3.2.57 | shell 元老；`${q//|/ }` 拆表 + `printf '%b'` | macOS 自带 Bash 3.2，没有关联数组等新特性；已在 Bash 3.2 实测 |
| 1991 | Python 3 | `/usr/bin/python3` 3.9.6 | 易读脚本；`bytes.fromhex` + `sys.stdout.buffer.write` | 系统 Python 3.9，模板保持 3.8+ 兼容；避免 `print` 自动换行 |
| 1995 | JavaScript | `node` v26.15.1（或 bun 1.5） | 浏览器/Node 脚本；手写 hex 解码 + `process.stdout.write(Buffer.from(...))` | 无需 npm 依赖；Node 26 直接运行 `.js` |
| 1995 | Ruby | `/usr/bin/ruby` 2.6.10 | 与原版 QR.rb 同语言；`[hex].pack("H*")` | 2.6 语法兼容；本机实测 `ruby QR.rb` 可输出 1,159,912 B（与 `QR.rs` 大小一致） |
| 2009 | Go | `/opt/homebrew/bin/go` 1.27.5 | 现代编译型；`encoding/hex` + `strings.Split`（旧 demo 已有） | 首编略慢（1–2 s 级）；`os.Stdout.Write` 无额外换行 |
| 2010 | Rust | `/Users/l/.cargo/bin/rustc` 1.100.1 | 现代系统语言；手写 hex 解码 + `stdout().write_all` | 编译 1–2 s，无外部 crate；Rust 首次出现 2010、1.0 发布于 2015，年份口径需注明 |
| 2012 | TypeScript | `node` v26.15.1（原生 type stripping） | 现代 JS 变体；模板为纯 TS 语法，无类型体操 | 无需 `tsc` / npm，直接 `node file.ts` 执行；无额外换行写 `process.stdout.write` |
| 2016 | Zig | `/opt/homebrew/bin/zig` 0.15.2 | 现代系统/手动内存管理；`std.posix.write` 循环写 fd 1 | 0.15 API 变动大（`std.io` 新旧差异），`try` 写会报 value ignored，需显式丢弃/循环；锁定版本 |

已实现闭环顺序（`demo/chrono-relay/langs.mjs` 的 `RING`）：`C 1972 → AWK 1977 → C++ 1985 → Perl 5 1987 → Bash 1989 → Python 3 1991 → JavaScript 1995 → Ruby 1995 → Go 2009 → Rust 2010 → TypeScript 2012 → Zig 2016 → C`（零安装、覆盖 1972–2016；1995 年 JavaScript 5 月发布，排在同年的 Ruby 12 月之前）。

实测（2026-12-20，macOS 27.3 arm64 / Node v26.15.1）：共享表 Q 12 阶段 `1,199 → 8,947 B`（24 段），最终源 9,071–9,877 B；12 跳全部逐字节相等，第二圈 C 再打印 AWK（sha256 `979a8b4c48c9`）一致；非闭合边对照（Zig 插到 C 与 AWK 之间）同样 12/12 闭合；全 12 阶段 + 对照约 19.4 s，`--ring` 约 6.2 s。
已落地文件：`demo/chrono-relay/{langs,build,run,doctor}.mjs`、`README.md`；视频分镜 `video/chrono-relay/{index.html,extract-data.mjs,run-snapshot.json,render.mjs,script.md}`（90 s / 5 章 / 15 字幕）；站点 `site/` 已加入 `scenes/chrono-relay` 与视频 04 条目。
其他零安装候选（未入 MVP）：1988 Tcl（tclsh 8.5，无 `binary encode`，需 `format %c` 循环）；Swift 2014 已实测可编译写字节，但按反馈本阶段暂不使用。

### 2.2 扩展主环（+3 棒 = 13 棒闭环，推荐目标）

| 年份（待核实） | 语言 | 本机可用性 | 获取方式 | 趣味点 / 备注 |
| --- | --- | --- | --- | --- |
| 1958 | Lisp（Common Lisp / SBCL） | 未装 | `brew install sbcl`（brew 可查） | 最早的高级语言与括号美学；`write-string` / `parse-integer`；注意引号与列表转义。年份按 Lisp 1958 记，实现用 SBCL/Common Lisp，需在 README 注明 |
| 1984（约） | PostScript | **已装** Ghostscript 10.08.1（`gs`） | 无需安装 | **换介质彩蛋**：页面描述语言。`gs -q -dNODISPLAY -dBATCH file.ps` 可用；需先验证 hex string 转字节后用 `print` 能否逐字节、无附加换行输出 |
| 1993 | Lua | 未装 | `brew install lua`（小体积） | 轻量嵌入式脚本；`gsub("%x%x", ...)` 解码、`io.write` 输出 |

最终 13 棒候选（按反馈去掉 Swift，换成已在环里的 C++ 1985）：`Lisp 1958 → C 1972 → AWK 1977 → PostScript 1984 → C++ 1985 → Perl 5 1987 → Bash 1989 → Python 3 1991 → Lua 1993 → Ruby 1995 → Go 2009 → Rust 2010 → Zig 2016 → 回到 Lisp`。
这样 1950s / 70s / 80s / 90s / 2000s–2010s 每段都有记忆点，只有 2 个 brew 安装（sbcl、lua），其余全在本机。若想保留旧 demo 的 Java / JavaScript 记忆点，可用 Java（`brew install openjdk`）替换 Zig 或作为第 14 棒可选分支。

### 2.3 更新的语言候选（2010s / 2020s）

**已在本机、已入 MVP**：C++ 1985、JavaScript 1995、TypeScript 2012（Node 26 原生 type stripping）、Zig 2016。Swift 2014 本机可编译写字节，但按反馈本阶段暂不使用。TypeScript/Node 的启动开销比编译型小，模板只是纯 TS 语法，不含类型体操。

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

建议：**MVP 已定稿为零安装 12 棒（不含 Swift）**；如果愿意为「更新的语言」装一个 brew 包，优先试 Odin（2016，编译型，和现有工具的调用方式最接近）或 V（2019，语法最轻），先用一个小原型确认能无换行写字节再放进环。Gleam 可以放到下一季「换介质/多范式」再考虑。

### 2.4 更大候选池（一句话评估）

| 语言 / 类别 | 约年份（待核实） | 本机现状 | 获取 / 备注 |
| --- | --- | --- | --- |
| C++ | 1985 | 已装 clang++ | 与 C 太接近，可作替补 |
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
| TypeScript | 2012 | 已装 Node 26（可原生 type stripping，已实测能跑简单 `.ts`） | 可作 JavaScript 的现代变体；或 `brew install deno` |
| Crystal / Nim | 2014 / 2008 | 未装 | `brew install crystal` / `nim`；现代编译候选，选一 |
| Zig | 2016 | 已装 0.15.2 | API 变动较大，模板要锁版本 |
| PostScript | 1984（约） | 已装 `gs` 10.08.1 | 换介质首选（已入主环） |
| XSLT 1.0 | 1999 | 已装 `xsltproc` | 换介质候选（xml → text）；纯 XSLT 无 hex 解码，模板设计成本中等 |
| XSLT / SVG / TeX / Makefile / CMake | — | TeX、ImageMagick、make/cmake、Ghostscript 均已装 | 介质/文档类，适合第二季玩「换介质接力」时再展开 |
| Piet、Ook!、Whitespace、Shakespeare、Chef、Brainfuck、Befunge、INTERCAL、LOLCODE、Unlambda 等 | — | 未装解释器 | 需要仓库 `Dockerfile`（Ubuntu 26.04）或 `vendor/` 里构建，视觉奇观强、环境成本高，放「介质/奇观」阶段或 Docker/UTM 里做 |

> 说明：Homebrew 公式名以本机 `brew search` 实测为准；上表「未装」项多数已确认 brew 有 formula（`openjdk`、`lua`、`php`、`sbcl`、`guile`、`chicken`、`racket`、`swi-prolog`、`gforth`、`gnucobol`、`fpc`、`gnuplot`、`r`、`ghc`、`ocaml`、`clojure`、`kotlin`、`scala`、`groovy`、`dotnet`、`erlang`、`elixir`、`crystal`、`nim`、`julia`、`pike`、`slang`、`vala`、`asymptote`、`libxslt`、`gawk`、`gnu-sed` 等）。安装前仍以 `brew info <formula>` 为准。

## 3. 实现结构建议（下一轮若开工）

- **目录**：`demo/chrono-relay/`（唯一的 demo 目录；旧 5 语言原型与 `demo/qfree-ring/` 已清理，插入实验合并于此），生成物 `steps/`、`run/` 继续被 `.gitignore` 忽略（已有 `/demo/*/steps/` 与 `/demo/*/run/` 规则）。
- **文件**：
  - `langs.mjs`：语言元数据（`key / name / year / yearSource / file / template`）与 `buildRingSources(order)`；每个新的 `template(next)` 提供 `pre` + `post`。
  - `build.mjs`：只生成环源码到 `steps/`；导出 `buildRing(outDir, order)` 支持任意顺序。
  - `run.mjs`：12 个插入阶段 + 非闭合边对照（`--ring` / `--control` 可单选）、逐跳比对字节、写 `run/report.json`（含 `platform`、`node` 版本、每个语言的运行时版本、耗时）。
  - `doctor.mjs`：检查所需命令/版本，缺失时打印提示；不自动安装。
  - `README.md`：语言表、年份来源链接、运行方式、诚实边界（共享表路线，非原版机制）。
- **阶段划分**：
  1. **M0（已完成，2026-12-20）**：12 棒零安装环（§2.1，不含 Swift；含 C++ / JavaScript / TypeScript / Zig），全闭合 + 第二圈 + 非闭合边对照实测通过；视频分镜 `video/chrono-relay/` 已可播并接入站点。
  2. **M1**：加 Lisp、Lua（2 条 brew：sbcl + lua）→ 13 棒（可并入本轮 12 棒）。
  3. **M2**：PostScript 换介质彩蛋（先用一个小原型验证 `gs` 的逐字节 stdout，再决定是否入环）。
  4. **M3（可选）**：从 Odin / V / Gleam 中选一个更新语言（需 brew）；或 XSLT / gnuplot / Piet（需容器）等。
- **技术约定**：
  - 所有生成源码纯 ASCII（0x20–0x7E）+ LF 结尾，沿用 `checkSource` 断言；
  - 每个程序用自己语言的「二进制/无额外换行」写法输出，避免语言自动加换行；
  - 模板里的 `next` 索引按环顺序计算，与旧 demo 相同（`2*next` 与 `2*next+1`）；
  - 年份、源码大小、sha256、耗时写入报告，方便做图/视频素材；
  - 早期原型的 C 模板是 Windows 版（`<io.h>`、`_setmode`），新实现已按 POSIX（`clang` + `fwrite`）重写；旧原型已清理，需要对照时查 git 历史。

## 4. 本机环境清单（2026-12-20 实测，macOS 27.3 arm64）

### 4.1 已安装、可直接用于 demo

| 类别 | 工具 / 版本 | 路径 |
| --- | --- | --- |
| 运行时 / 脚本 | Node v26.15.1、npm 11.21.3、Bun 1.5.0、Python 3.9.6（系统）、Ruby 2.6.10（系统）、Perl 5.34.1、Tcl 8.5、Bash 3.2.57、zsh 5.9、dash、ksh 93u+、BSD awk / sed、bc、dc | `/opt/homebrew/bin`、`/usr/bin`、`/bin` |
| 编译型 | Apple clang 21.0.0（C/C++/ObjC）、Swift 6.4.4（Xcode）、Go 1.27.5、Rust 1.100.1（rustup）、Zig 0.15.2 | `/usr/bin`、`/opt/homebrew/bin`、`~/.cargo/bin` |
| 游戏/介质/文档 | Ghostscript 10.08.1（PostScript）、`xsltproc`、`xmllint`、ImageMagick 7.1.2-38（`magick`）、ffmpeg 9.1、TeX Live 2026（`pdflatex` / `xelatex`）、NASM 3.02 | `/opt/homebrew/bin`、`/usr/bin`、`/Library/TeX/texbin` |
| 构建/工具 | make 3.81、cmake 4.5.2、ninja 1.13.2、Homebrew 7.0.21、fnm 1.39.0、uv 0.14.0、gh 2.108.0、UTM.app、Xcode.app | `/usr/bin`、`/opt/homebrew/bin`、`/Applications` |

### 4.2 未安装 / 不可用

- **Java**：`/usr/bin/java`、`javac` 存在但报 `Unable to locate a Java Runtime`（只是 macOS stub）；没有 dotnet / mono。
- **脚本/动态语言**：Lua、PHP、gawk、R、Julia、Erlang/Elixir、SBCL、Guile/Chicken/Racket、SWI-Prolog、gforth、OCaml、GHC 等未装。
- **容器/虚拟机工具**：Docker CLI、podman、colima、lima 均未装（`UTM.app` 已装，但 `utmctl list` 目前没有 VM；`/Volumes/MOVESPEED` 还有约 754 GiB 可用，磁盘空间充足）。
- **版本管理**：`mise`、`asdf`、`nix` 未装；现有 `fnm`（Node）与 `uv`（Python）可用；`/usr/bin/ruby` 2.6.10 与 `/usr/bin/python3` 3.9.6 偏旧（但足以跑本规划里的模板；Ruby 2.6 实测可直接执行 `ruby QR.rb`，3.2 s 输出 1,159,912 B）。
- **系统自带 Bash 3.2 / BSD awk / BSD sed / Tcl 8.5**：写模板时不能依赖 GNU 扩展、Bash 4+ 语法或 Tcl 8.6 的 `binary encode`（可用 `format %c` 或加装 `bash`/`gawk`/`gnu-sed`/`tcl-tk`，但那会改变 PATH 版本，建议先按系统版本写）。
- **已实测的零安装新语言**：Swift 6.4.4 用 `swiftc` 编译约 1.4 s 并可用 `FileHandle.standardOutput.write(Data(...))` 正确写出字节；Zig 0.15.2 用 `zig build-exe` 约 1.1 s、`_ = try std.posix.write(1, ...)` 可写字节（直接写 `try` 会报 `value of type 'usize' ignored`，必须显式丢弃或 `writeAll`）；Node 26 / Bun 1.5 可直接执行简单 `.ts` 并用 `process.stdout.write(Uint8Array)` 写字节。

### 4.3 PATH 与优先级观察

当前 PATH 顺序里 `/Users/l/.minimax/bin`、`/Users/l/.cargo/bin`、`/opt/homebrew/bin` 在 `/usr/bin` 之前；但 Ruby / Python 目前只有 `/usr/bin` 系统版本。若之后用 `mise`/`brew` 安装新版，建议在项目内固定版本并确认 `which ruby` / `which python3` 指向符合预期，避免「命令行与脚本用的不是同一个解释器」。

## 5. 环境管理：需要吗？怎么维护？

**结论：这个 demo 不需要完整的环境管理器。** 不用装 mise / asdf / nix，也不用一开始就上 Brewfile 或容器；当前 Homebrew + 已装工具 + 一个 `doctor.mjs` 就够跑 12 棒零安装 MVP（已实现）。建议把环境管理成本压到最低：

1. **按需装包，不预先治理**：M0 不装任何东西；M1 需要 `sbcl`、`lua` 时直接 `brew install sbcl lua` 即可。若想留下可复现记录，再把实际用到的公式写进 `Brewfile`（它只是安装清单，不是运行时管理器；`brew bundle` 可选）。
2. **版本固定靠「报告」而不是「管理器」**：`doctor.mjs` 检查命令是否存在并打印 `brew install` 提示；`run.mjs` 把 `platform`、node 版本、各语言实际版本与耗时写进 `run/report.json`。知道谁跑过、哪版跑通即可。
3. **只有做「多版本同环」时才需要 mise/容器**：如果另行做 Version Relay（Python 2.7→3.x、Ruby 1.8→3.x、Java 8→21 等）再考虑 `mise` / `pyenv` / Docker / UTM；当前年代环每个语言只用本机现有版本，不引入版本管理。
4. **重型 / 奇观语言放容器或 UTM**：完整 128 步与 `vendor/` 依赖用仓库 `Dockerfile`（Ubuntu 26.04）；本机没有 Docker CLI，可选 `brew install lima docker` / `colima docker`，或用已装的 UTM.app 建 Ubuntu 26.04 arm64 VM。小 demo 10–13 棒建议宿主原生跑，容器只留给 Fortran / COBOL / Octave / Piet 等。
5. **卫生与文档**：不 `sudo gem/pip install`；node 侧用 npx/local，Python 小工具继续用现有 `uv tool`/`uvx`；`.DS_Store`、`._*` 加入 `.gitignore` 并用 `dot_clean .` 清理；现有 `fnm`/`uv` 保留即可。新 demo 的 README 写清当前 macOS 实测版本；旧原型的 Windows 数据只留在 `plans/q-table-necessity.md` 与 git 历史。
6. **可选加分项**：等 MVP 跑通后再加 CI（ubuntu-latest 安装核心语言跑一遍闭环）；录制前不随意 `brew upgrade`，升级后对比 `run/report.json` 的字节与 sha256。

## 6. 待拍板问题 / 下一步

已拍板并落地（2026-12-20）：
- 采用 `demo/chrono-relay/` + 共享表 Q 路线；目录已整理为唯一实现，旧 5 语言原型与 `demo/qfree-ring/` 已清理，插入实验（1 棒自打印逐次插入 12 阶段 + 非闭合边对照）合并进同一个 demo。
- MVP 定为 **12 棒零安装环**，不含 Swift，纳入 C++ / JavaScript / TypeScript / Zig；12/12 实测闭合、第二圈一致。
- MVP 不拆版本（Python 3 按 1991、Perl 5 按 1987 参与排序，运行时用本机现代版本）。
- 视频分镜 `video/chrono-relay/`（90 秒 / 5 章 / 15 字幕）已完成并抽帧检查，接入站点 `site/`。

仍待办 / 待拍板：
1. **年份核实**：用权威来源逐条核实 12 个首次出现年并补链接（当前仍是规划初值；1995 年 JS 5 月早于 Ruby 12 月）。
2. **成片与发布**：视频 04 尚未导出 MP4；在 `site/series.js` 的 `episodes[3]` 填入 `videoUrl` / `embedUrl` 即可发布。
3. **扩展环**：是否 `brew install sbcl lua` 加 Lisp 1958 / Lua 1993 成 13 棒；PostScript（`gs` 已装）先做换介质原型验证 `gs` 逐字节 stdout。
4. **更新语言**：是否再装 Odin 2016 / V 2019 / Gleam 2020 等；继续用 12 棒零安装版也可。
5. **「年代轴环形图」静态页/海报**：可作为后续副产品（HTML/SVG），不在本轮 MVP 内。
6. **版本拆分另案**：是否另做「Version Relay」（Python 2.7→3.x、Ruby 1.8→3.x、Node 0.x→26、Java 8→21）作为独立 demo。
