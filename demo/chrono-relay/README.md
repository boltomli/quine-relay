# Chrono-Relay — 零安装的年代环 demo（12 棒 + 插入实验）

按「首次公开发布 / 出现年份」排成一圈的 12 棒 quine 接力 demo：每种语言运行后打印下一棒的完整源码，最后一棒 Zig 打印回第一棒的 C，第二圈仍逐字节一致。所有语言均使用本机现成运行时，**0 次安装**。

- 定位：**玩法 demo**，共享表 Q 路线，**不是**原版 `QR.rb` 的嵌套 + `ABBREV` / Re-Pair / `uroboros.txt` 压缩机制，不冒充原版。
- 本目录合并了早期两个原型：旧 `demo/chrono-relay/`（5 语言「在自打印里插入一种语言」）与 `demo/qfree-ring/`（无 Q 对照实验）。旧目录已清理，插入实验（1 棒自打印逐次插入 + 非闭合边对照）保留在本 demo 中；Q-free 对照结论见 `plans/q-table-necessity.md`。
- 按反馈**不含 Swift**；纳入 C++（1985）、JavaScript（1995）、TypeScript（2012），三者本机均有现成运行时。
- 旧的原型运行数据（Windows / Java 入环 / 5 语言）只保留在 git 历史与 `plans/q-table-necessity.md` 中；本 README 的实测数据均为本轮 macOS 零安装 12 棒版本。

## 运行

```sh
node demo/chrono-relay/doctor.mjs          # 检查 11 个命令是否存在并打印版本；缺失只提示，不自动安装
node demo/chrono-relay/build.mjs           # 只生成 12 份环源码到 steps/
node demo/chrono-relay/run.mjs             # 12 个插入阶段 + 非闭合边对照 + 最终环，写 run/report.json
node demo/chrono-relay/run.mjs --ring      # 只跑最终 12 棒环
node demo/chrono-relay/run.mjs --control   # 只跑非闭合边对照（把 Zig 插到 C 与 AWK 之间）
```

- `run.mjs` 每个阶段：生成本阶段环源码 → 真实执行每种语言 → 与下一棒源文件**逐字节比较**；最终环跑完 12 跳后再执行第一棒验证第二圈（lap 2）。任何一跳不一致或缺失均以非零退出码结束。
- 实测耗时（2026-12-20，macOS 27.3 arm64 / Node v26.15.1）：全 12 阶段 + 非闭合边对照约 19.4 s，`--ring` 约 6.2 s。
- `steps/` 与 `run/` 是生成物，已被 `.gitignore` 的 `/demo/*/steps/` 与 `/demo/*/run/` 忽略。

## 插入规则与阶段（合并早期插入实验）

在闭合环的边 `A → B` 上插入新语言 `X`，做三件事：

1. 把 `X` 的模板两半 `(pre_X, post_X)` hex 编码后加进共享表 `Q`（`Q` 按 `|` 连接各段）；
2. 把 `A` 的「下一棒索引」从 `B` 改成 `X`，再让 `X` 的下一棒指向 `B`；
3. 用新的 `Q` 重新生成环里所有程序（`Q` 变了，每个程序都会变）。

起点是 1 种语言的 C 自打印（`Q` 只含 C 自己的两段，1,199 B）；随后每个阶段在闭合边插入下一种语言，从 `C → C` 改为 `C → AWK → C`，再依次插入 C++、Perl 5、Bash、Python 3、JavaScript、Ruby、Go、Rust、TypeScript、Zig。每一步都真实运行并验证整圈闭合。

`run.mjs` 还保留早期原型的**非闭合边对照阶段** `control`：顺序为 `C → Zig → AWK → C++ → Perl 5 → Bash → Python 3 → JavaScript → Ruby → Go → Rust → TypeScript`，即把 Zig 插到 `C` 与 `AWK` 之间而不是闭合边上。它不是年代顺序，但 12/12 同样逐字节闭合，说明插入位置不限于闭合边。

## 机制：共享表 Q

每个程序 = `pre[next]` + `Q` + `post[next]`：

- `Q` 是同一张十六进制表，按语言对存放每棒的 `(pre, post)` 两段 hex，段间用 `|` 分隔；12 棒共 24 段。
- 第 k 棒先按索引解码并打印下一棒的 `pre`、再原样打印整张 `Q`、最后打印下一棒的 `post`；三段输出拼起来**逐字节等于下一棒源码**。
- 每棒都携带整张表，所以 Q 随插入语言增长：阶段 01→12 为 **1,199 → 8,947 B**（24 段），最终源码 9,071–9,877 B。
- 所有生成源码均为纯 ASCII（0x20–0x7E）+ LF 结尾，由 `langs.mjs` 的 `checkSource` 断言。
- `buildRingSources(order)` 支持任意顺序数组（`demo/chrono-relay/build.mjs` 的 `buildRing(outDir, order)` 即基于它），这也是非闭合边对照与将来自定义环的基础。

## 闭环顺序（12 棒）

| # | 首次出现年 | 语言 | 本机运行时（实测版本） | 生成源文件 | 生成大小 |
| --- | --- | --- | --- | --- | --- |
| 01 | 1972 | C | `clang` 21.0.0 | `steps/stage12/ring01_c.c` | 9,546 B |
| 02 | 1977 | AWK | `awk` 20200816（BSD awk） | `steps/stage12/ring02_awk.awk` | 9,449 B |
| 03 | 1985 | C++ | `clang++` 21.0.0 | `steps/stage12/ring03_cpp.cpp` | 9,591 B |
| 04 | 1987 | Perl 5 | `perl` 5.34.1 | `steps/stage12/ring04_perl.pl` | 9,090 B |
| 05 | 1989 | Bash | `bash` 3.2.57 | `steps/stage12/ring05_bash.sh` | 9,133 B |
| 06 | 1991 | Python 3 | `python3` 3.9.6 | `steps/stage12/ring06_python.py` | 9,071 B |
| 07 | 1995 | JavaScript | `node` v26.15.1 | `steps/stage12/ring07_javascript.js` | 9,115 B |
| 08 | 1995 | Ruby | `ruby` 2.6.10 | `steps/stage12/ring08_ruby.rb` | 9,076 B |
| 09 | 2009 | Go | `go` 1.27.5 | `steps/stage12/ring09_go.go` | 9,222 B |
| 10 | 2010 | Rust | `rustc` 1.100.1 | `steps/stage12/ring10_rust.rs` | 9,515 B |
| 11 | 2012 | TypeScript | `node` v26.15.1（原生 type stripping） | `steps/stage12/ring11_typescript.ts` | 9,141 B |
| 12 | 2016 | Zig | `zig` 0.15.2 | `steps/stage12/ring12_zig.zig` | 9,877 B |

> 年份口径：**语言首次公开发布 / 出现年份**，同年按发布先后排——1995 年 JavaScript（按 1995-05 首次公开口径）排在 Ruby（1995-12）之前。JavaScript 的 1995 年有 5 月与 12 月两种常见口径，对外引用前需统一并补权威来源链接（见文末「年份口径与来源」）。
> 「Python 3」在环里代表 Python（首次出现 1991），运行时是系统 Python 3.9.6；「Perl 5」同理（首次出现 1987，运行时 Perl 5.34.1）。按版本拆分另案讨论，不放进本 MVP。

## 实测结果（2026-12-20 · macOS 27.3 arm64 · Node v26.15.1）

12 个插入阶段全部 OK（共享表 Q 大小）：`1,199 → 2,205 → 3,495 → 3,783 → 4,153 → 4,403 → 4,741 → 5,001 → 5,553 → 6,691 → 7,081 → 8,947 B`；每阶段跳数等于语言数，全部逐字节闭合。

最终 12 跳（每跳输出与下一棒源文件逐字节相等）：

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

第二圈：C 再次打印 `ring02_awk.awk`（sha256 `979a8b4c48c9`），与第一圈一致。
非闭合边对照 `control`（C → Zig → AWK → … → TypeScript → C）：12/12 跳全部逐字节相等，共享表 Q 8,947 B，环闭合。

`video/chrono-relay/run-snapshot.json` 保存了最终环的实测裁剪快照（供视频分镜 `extract-data.mjs` 断言与取数，不依赖 CI 现场执行语言）。

## 与 QR.rb 的「插入一种语言」对照

- **本 demo（共享表 Q）**：插入 = 给新语言补一对 `(pre, post)` 模板放进 Q、更新前驱索引、用新 Q 重新生成全环；程序都在 9–10 KB，每一步可直接读、直接跑；没有嵌套与压缩。
- **原版 `QR.rb`**：每个语言是 `src/code-gen.rb` 的一个 `CodeGen` 子类，模板带 `PREV` 洞；`src/QR.rb.gen.rb` 用 `inject` 从自引用种子 `"eval$s=%q(#$s)"` 由内向外折叠，再过 `check` / `run_check`，最后经 `ABBREV`、Re-Pair 与 `uroboros.txt` 挖洞压进 13,664 B。插入 = 多写一个子类、多折叠一层、多过一道 check、重新压缩。

## 年份口径与来源

统一口径：**首次公开发布（或首次出现）年份**。

已从早期原型沿用、当时（2026-12-18）用 `web_fetch` 核对过的来源：

| 语言 | 采用年份 | 口径与争议 | 核查来源 |
| --- | --- | --- | --- |
| C | 1972 | 语言诞生年（贝尔实验室，Dennis Ritchie）；1989 年才首次标准化（C89） | 维基百科 C (programming language) https://en.wikipedia.org/wiki/C_(programming_language) |
| Bash | 1989 | 1987 年开始编写，1989-06-08 发布 1.0 | 科普中国《bash》条目 https://www.kepuchina.cn/article/articleinfo?business_type=100&classify=0&ar_id=361317 |
| Go | 2009 | 2009-11-10 开源发布 | go.dev/blog/1year https://go.dev/blog/1year |

以下年份仍为规划初值，对外引用前需逐条以权威来源（官方发布说明、维基百科、HOPL 等）核实并补充链接：

- JavaScript 1995（首次公开有 1995-05 与 1995-12 两种口径；本环取 1995-05 排在 Ruby 1995-12 之前，来源待补）、Ruby 1995（0.95，1995-12-21）、AWK 1977（Aho–Weinberger–Kernighan；1985 扩展）、C++ 1985（Bjarne Stroustrup《The C++ Programming Language》）、Perl 1987（Larry Wall 发布）、Python 1991（0.9.0）、Rust 2010（首次发布；1.0 在 2015）、TypeScript 2012（2012-10 发布）、Zig 2016（首次发布；API 变动频繁，模板锁 0.15.2）。

## 文件

| 文件 | 作用 |
| --- | --- |
| `langs.mjs` | 12 种语言元数据（`key / name / year / file / runtime / template`）、`RING`、`byKey()`、`buildRingSources(order)`、`checkSource()`；生成源码并断言 ASCII + LF |
| `build.mjs` | `buildRing(outDir, order)`；直接运行时生成最终环源码到 `steps/` |
| `run.mjs` | 12 个插入阶段 + 非闭合边对照（`--ring` / `--control` 可单选）、逐字节比较、耗时与 sha256 记录，写 `run/report.json` |
| `doctor.mjs` | 检查 11 个命令并打印版本，不自动安装 |
| `steps/`、`run/` | 生成物（已忽略，不入库） |

## 边界

- 年代环只验证「12 种语言按年代首尾相接」与「任意边插入仍闭合」的闭环玩法；不追求原版 `QR.rb` 的 13 KB 压缩与 128 棒规模。
- 模板考虑本机系统工具限制：Bash 3.2（无关联数组等新特性）、BSD awk、Python 3.9、Ruby 2.6、Zig 0.15.2；TypeScript 依赖 Node 26 原生 type stripping（无需 `tsc` 或 npm）。
- 不引入 `mise` / `asdf` / `nix`；多版本同环、重型/奇观语言（Fortran、COBOL、Piet 等）留给后续 Version Relay / 换介质接力或容器。
- 早期原型的 Windows / Java 5 语言数据仅作历史记录保存在 `plans/` 与 git 历史，不再在本目录维护。
