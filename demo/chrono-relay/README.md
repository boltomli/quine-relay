# Chrono-Relay — Q-free 年代环 demo（12 棒，无共享表）

按「首次公开发布 / 出现年份」排成一圈的 12 棒 quine 接力 demo：每种语言运行后打印下一棒的完整源码，最后一棒 Python 3 打印回第一棒 JavaScript 生成器，第二圈仍逐字节一致。

基准代码库：**`boltomli/quine-relay` 的 `plan/videos-and-remix` 分支**（上游 `mame/quine-relay`，MIT License）；自视频 03《Chrono-Relay》起，本期实现、分镜与站点均以该分支为准。视频 03 分镜（130 秒 / 7 章）先以视频 02+《在自打印里插进一种语言》为前导，再以 A–E 方案对比表进入本目录的 Q-free 实现。

- **唯一实现：Q-free 环，没有共享表 Q。** 唯一的 JavaScript 生成器用 `f.toString()` 打印自身函数体，外面套回 `f=...;f()`；其余 11 种语言都是纯字面包装器——把下一棒完整源码原样嵌进字符串 / heredoc / raw string 后打印出来。12/12 跳逐字节闭合，第二圈一致，源码合计 59,131 B（生成器 3,243 B，其余 3,485–6,961 B）。
- 定位：**玩法 demo**，不是原版 `QR.rb` 的嵌套 + `ABBREV` / Re-Pair / `uroboros.txt` 压缩机制，不冒充原版。
- 按反馈**不含 Swift**；纳入 C++（1985）、JavaScript（1995）、TypeScript（2012）。
- 旧的原型运行数据（Windows / Java 入环 / 5 语言）只保留在 git 历史与 `plans/q-table-necessity.md` 中；早期共享表 Q 实现与旧 `demo/qfree-ring/` 目录均已从本目录移除/清理。

## 实现方案对比（仅文档 / 分镜对比表，不进实际实现）

| 方案 | 做法 | 规模 / 代价 | 闭环 | 定位 |
| --- | --- | --- | --- | --- |
| **A 共享表 Q** | 12 棒共用一张 hex 模板表 Q，按索引取下一棒模板 | 12 棒源码合计 111,826 B + 共享表 8,947 B | 12/12 闭合（历史实测） | 历史对照；demo 中已移除，只在此表出现 |
| **B Q-free** | JS `f.toString()` 自打印生成器 + 11 层字面包装器 | 源码 59,131 B（3,243–6,961 B/棒） | 12/12 + 第二圈一致 | **唯一实际实现 · 视频主线** |
| **C 纯字面嵌套** | 每层把下一棒源码原样包进字符串，没有自打印端点 | 外层严格大于内层 | 无法闭环（最内层要包含自己，与严格递减矛盾） | 仅对比表 |
| **D 原版 `QR.rb`** | CodeGen / `PREV` 洞 + `inject` + 自引用种子 + 压缩 | 128 棒 13,664 B（ABBREV / Re-Pair / `uroboros.txt`） | 128 棒闭合 | 原版（源码阅读，片中未运行） |
| **E 自读源文件** | 执行时打开自己的源文件原样输出 | 依赖外部文件 | 非 quine | 排除 |

> A / C / D / E 只出现在本表、视频分镜的「方案对比」章节与历史归档里；本目录的实际实现、执行器与视频后续画面只实现 **B（Q-free）**。

## 运行

```sh
node demo/chrono-relay/doctor.mjs      # 检查 11 个命令是否存在并打印版本；缺失只提示，不自动安装
node demo/chrono-relay/run-qfree.mjs   # 唯一实现：Q-free 12 棒环（无共享表），验证 12 跳 + 第二圈，写 run/qfree/report-qfree.json
```

- `run-qfree.mjs` 轮转到 JavaScript 起点逐跳执行：`JavaScript → Ruby → Go → Rust → TypeScript → Zig → C → AWK → C++ → Perl 5 → Bash → Python 3 → JavaScript`。每一跳都真实运行，输出与目标源文件**逐字节比较**；最后一棒 Python 3 必须输出 JavaScript 生成器源码本身（3,243 B，sha256 `617758b54289…`）；随后再执行一次生成器验证第二圈（输出回到 `ring08_ruby.rb`，sha256 `56a1bf37d89a…`）。任何一跳不一致或缺失均以非零退出码结束。
- 实测：Q-free 12 跳 + 第二圈约 3 s。
- `steps/` 与 `run/` 是生成物，已被 `.gitignore` 的 `/demo/*/steps/` 与 `/demo/*/run/` 忽略。

## 主线机制：Q-free（无共享表）

- **中心端点**：JavaScript 生成器 `f=()=>{ ... };f()` 用 `f.toString()` 重造自身源码（`f=` + `f.toString()` + `;f()`），共 3,243 B，纯 ASCII + LF。
- **其余 11 棒**：纯字面包装器——把下一棒完整源码包成字符串后打印。载体：Ruby heredoc、Go raw string、Rust raw string、TypeScript 字符串、Zig 多行 raw string、C 800 字符分块转义、AWK 转义、C++ raw string、Perl heredoc、Bash heredoc、Python 字符串。
- **没有共享表**：每个程序只包含「自己 + 下一棒完整源码」，没有所有棒共用的 Q，也没有模板表或索引。源码是嵌套字面量：Ruby 包装器 6,961 B 包着 Go 6,904 B，一路向内收成 Python 3,485 B，最后落到 JavaScript 生成器 3,243 B。
- **实测**：12/12 跳逐字节相等，第二圈一致，源码合计 59,131 B。

| 执行序 | 首次出现年 | 语言 | 执行命令 | 打印目标 | 输出字节 | sha256（前 12 位） | 编译 / 运行 | 结果 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | 1995 | JavaScript | node | `ring08_ruby.rb` | 6,961 | `56a1bf37d89a` | — / 41 ms | OK |
| 02 | 1995 | Ruby | ruby | `ring09_go.go` | 6,904 | `718dcbbbe419` | — / 43 ms | OK |
| 03 | 2009 | Go | go | `ring10_rust.rs` | 6,831 | `049466d85d21` | 36 ms / 30 ms | OK |
| 04 | 2010 | Rust | rustc | `ring11_typescript.ts` | 6,790 | `777c4cefd175` | 104 ms / 442 ms | OK |
| 05 | 2012 | TypeScript | node | `ring12_zig.zig` | 5,287 | `4e7de8e4d61a` | — / 105 ms | OK |
| 06 | 2016 | Zig | zig | `ring01_c.c` | 4,877 | `33c93a987aa0` | 526 ms / 389 ms | OK |
| 07 | 1972 | C | gcc | `ring02_awk.awk` | 4,033 | `096bc348912e` | 84 ms / 408 ms | OK |
| 08 | 1977 | AWK | awk | `ring03_cpp.cpp` | 3,655 | `74d675720f0b` | — / 7 ms | OK |
| 09 | 1985 | C++ | g++ | `ring04_perl.pl` | 3,550 | `32f710f26b37` | 82 ms / 319 ms | OK |
| 10 | 1987 | Perl 5 | perl | `ring05_bash.sh` | 3,515 | `09efa7adf374` | — / 13 ms | OK |
| 11 | 1989 | Bash | bash | `ring06_python.py` | 3,485 | `8cd7e2d276ac` | — / 12 ms | OK |
| 12 | 1991 | Python 3 | python3 | `ring07_javascript.js`（闭合） | 3,243 | `617758b54289` | — / 37 ms | OK |

第二圈：生成的 JavaScript 生成器再次打印 `ring08_ruby.rb`（sha256 `56a1bf37d89a`），与第一跳一致。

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
| `qfree.mjs` | 唯一实现 Q-free 生成器：JS `f.toString()` 自打印端点 + 11 种字面包装器；导出 `QFREE_ORDER`、`buildQfreeGenerator()` |
| `run-qfree.mjs` | 唯一执行器：逐跳真实执行 12 棒 + 第二圈 + 逐字节校验，打印源码体积，写 `run/qfree/report-qfree.json` |
| `langs.mjs` | 12 种语言元数据（`key / name / year / file / tool`）、`RING`、`byKey()` |
| `doctor.mjs` | 检查 11 个命令并打印版本，不自动安装 |
| `steps/`、`run/` | 生成物（已忽略，不入库） |

## 边界

- 年代环只验证「12 种语言按年代首尾相接」与「任意边插入仍闭合」的闭环玩法；不追求原版 `QR.rb` 的 13 KB 压缩与 128 棒规模。
- C / C++ 的编译命令分别是 `gcc` 与 `g++`（C11 / C++17）；TypeScript 直接用 `node` 执行（原生 type stripping，无需 `tsc` 或 npm）。
- 模板兼容较旧版本工具：Bash 3.2（无关联数组等新特性）、BSD awk、Python 3.9、Ruby 2.6、Zig 0.15.2。
- 不引入 `mise` / `asdf` / `nix`；多版本同环、重型/奇观语言（Fortran、COBOL、Piet 等）留给后续 Version Relay / 换介质接力或容器。
- 早期原型的 Windows / Java 5 语言数据仅作历史记录保存在 `plans/` 与 git 历史，不再在本目录维护。
