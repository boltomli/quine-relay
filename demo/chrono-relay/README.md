# Chrono Relay Demo：在自打印里插入一种语言

> **历史原型 · 非原版机制**：这是早期探索时自造的共享表 Q 演示，**不是**仓库原版 `QR.rb` 的机制，不参与视频 2（原版机制版）主线，也不在站点主叙事中展示。保留供参考与练习；原版机制见 `src/code-gen.rb`、`src/QR.rb.gen.rb` 与 `plans/video-02-nested-dolls.md`。

这个 demo 的重点不是语言清单，而是一个操作：**怎样在“打印自己”的程序（quine）中间插入一种新语言，而且插入之后环仍然闭合**。

从 1 个 C 的自打印程序出发，依次插入 Bash、Java、JavaScript、Go——每一步都真实编译/运行并逐字节核对：最后一棒打印出来的正好是第一棒的源码。按首次发布年份排，最终得到 5 种语言的闭环：1972 C → 1989 Bash → 1995 Java → 1995 JavaScript → 2009 Go → 1972 C。

## 运行

在仓库根目录：

```
node demo/chrono-relay/run.mjs
```

依次跑 6 个阶段（见下表）：stage1 是 1 种语言的自打印；stage2–5 每次在环上插入一种新语言并验证闭合；stage6 是对照实验——把 Go 插到环的中间（C 与 Bash 之间，而非闭合边），同样闭合。每阶段源码生成在 `steps/<阶段>/`，捕获输出写在 `run/<阶段>/`，每一棒的 stdout 与下一棒源码逐字节比较（最后一棒与第一棒比）。全部通过退出码 0；任何一棒不一致退出码 1，并打印首个不同字节的位置和上下文。生成物 `steps/`、`run/` 已被 `.gitignore` 忽略。

只生成最终 5 语言环到 `steps/`：`node demo/chrono-relay/build.mjs`。

PATH 中需要的命令：`node`、`zig`（只作 `zig cc` 编译器）、`bash`、`java`、`go`。

## 插入规则

环是闭合的：每个程序打印下一棒源码的全部字节，最后一棒打印回第一棒。在边 `A → B` 上插入新语言 `X`，做三件事：

1. 把 `X` 的模板两半 `(pre_X, post_X)` 加进共享表 `Q`（`Q` = 环上所有成员模板做 hex 编码后按 `|` 连接）；
2. 把 `A` 的“下一棒索引”从 `B` 改成 `X`，再让 `X` 的下一棒指向 `B`；
3. 用新的 `Q` 重新生成环里的所有程序（`Q` 变了，每个程序都会变）。

关键：每个程序不是“把下一棒全文装进自己的字面量”，而是“按索引从共享表 `Q` 里取出下一棒的模板，拼在同样的 `Q` 两边”。所以插入只让 `Q` 变长（所有程序同步变大），不会形成越套越大的嵌套——这就是字面套娃（第 k 棒必然比第 k+1 棒大）闭不了环、而这里能闭合的原因。

起点（1 种语言）：环里只有 C，`Q` 只含 C 自己的两段模板（hex 后 1509 字节），C 的“下一棒”就是自己：程序输出 `pre_C + Q + post_C`，逐字节等于它自己的源码——一个自打印程序。把唯一的一条边 `C → C` 换成 `C → Bash → C`，就完成了第一次“在自打印中间插入一种语言”。

## 实测结果（2026-12-18，win32，node v22.22.3）

| 阶段 | 环（按年份） | 插入动作 | 共享表 Q | 跳数 | 结果 |
| --- | --- | --- | ---: | --- | --- |
| stage1 | C | 起点：C 打印它自己（quine） | 1509 B | 1/1 | OK（自打印） |
| stage2 | C → Bash | C → C 改为 C → Bash → C | 1879 B | 2/2 | OK（环闭合） |
| stage3 | C → Bash → Java | 插到闭合边 Bash → C 之间 | 3069 B | 3/3 | OK（环闭合） |
| stage4 | C → Bash → Java → JavaScript | 插到闭合边 Java → C 之间 | 3367 B | 4/4 | OK（环闭合） |
| stage5 | C → Bash → Java → JavaScript → Go | 插到闭合边 JavaScript → C 之间 | 3913 B | 5/5 | OK（环闭合） |
| stage6 | C → Go → Bash → Java → JavaScript | 对照：把 Go 插到 C 与 Bash 之间（非闭合边） | 3913 B | 5/5 | OK（环闭合） |

最终 5 语言环（stage5）逐跳明细：

| 棒 | 年份 | 语言 | 执行的文件 | 打印出 | 字节 | sha256[:12] | 匹配 |
| --- | --- | --- | --- | --- | ---: | --- | --- |
| 1 | 1972 | C | steps/stage5/ring01_c.c | ring02_bash.sh | 4097 | 31b4dc6b3009 | OK |
| 2 | 1989 | Bash | run/stage5/ring02_bash.sh | Ring03Java.java | 4507 | c00d389daaae | OK |
| 3 | 1995 | Java | run/stage5/Ring03Java.java | ring04_javascript.mjs | 4061 | aa8169513a38 | OK |
| 4 | 1995 | JavaScript | run/stage5/ring04_javascript.mjs | ring05_go.go | 4185 | 635a14ce831a | OK |
| 5 | 2009 | Go | run/stage5/ring05_go.go | ring01_c.c（闭合） | 4667 | 74220becf340 | OK |

- 第 5 棒 Go 打印出的 4667 字节就是 `steps/stage5/ring01_c.c`（sha256 `74220becf340`）：环闭合。
- 第二圈：把捕获到的 `run/stage5/closing_ring01_c.c` 再跑一遍，输出 4097 字节，sha256 仍为 `31b4dc6b3009`（= `ring02_bash.sh`）。
- 5 份源码大小：ring01 4667 / ring02 4097 / ring03 4507 / ring04 4061 / ring05 4185 字节，全部纯 ASCII + LF。逐阶段、逐跳记录都在 `run/report.json`。

## 五种语言各自怎么取表、还原字节

| 语言 | 机关 | 关键片段 |
| --- | --- | --- |
| C 1972 | 手写 hex 解码；按 `\|` 找第 idx 段；`fwrite` 逐字节写；`_setmode` 切二进制 stdout | `fwrite(&b, 1, 1, stdout)` |
| Bash 1989 | `${q//\|/ }` 把 `\|` 换成空格后放进数组；`printf '%b'` 把 `\xHH` 还原成字节 | `printf '%b' "$out"` |
| Java 1995 | 源码模式直接 `java Ring03Java.java`（类名=文件名）；`q.split("\\|")`；`System.out.write(byte[])` | `System.out.write(dec(t[N]))` |
| JavaScript 1995 | `Buffer.from(h, "hex").toString("latin1")` | `process.stdout.write(hex(t[N]) + Q + hex(t[M]))` |
| Go 2009 | 标准库 `encoding/hex` + `strings.Split` | `os.Stdout.Write(a)` |

模板全部是纯 ASCII，所以“字节 = 字符”，hex 解码后一一对应。

## 和 QR.rb 里的“插入”对照

QR.rb（mame/quine-relay）也把“插入一种语言”当作基本操作，但走的是另一条实现路线（以下读自本仓库 `src/code-gen.rb`、`src/QR.rb.gen.rb`）：

- **模板带洞**：每种语言是 `CodeGen` 的一个子类，`Code` 模板里有一个 `PREV` 占位符；把 `PREV` 换成下一棒的完整源码，就得到该语言“打印下一棒”的程序。`check` 校验下一棒源码能否合法放进该语言的字面量——例如 PostScript 的括号必须平衡、Promela 的输出必须以 `#` 结尾、Scala 的 JVM 常量池单项不超过 65535 字节、Python→Fortran 只接受 0..127 的字节。
- **插入 = 在折叠链里多套一层**：`QR.rb.gen.rb` 用 `GenSteps[0..-2].inject('"eval$s=%q(#$s)"')` 从自打印种子开始由内向外套上每一步模板；生成时用 `run_check` 逐步校验每棒的输出，再经 `ABBREV` 缩写、Re-Pair 字节对压缩和 `uroboros.txt` 蛇形挖洞，最终写成 13 KB 的 `QR.rb`。
- **闭环靠自引用种子**：种子 `"eval$s=%q(#$s)"` 引用外层程序自己的正文 `$s`，所以绕完 127 棒后最后一棒打印出的正是最初的 `QR.rb`；最外层用 `eval$s=%q(eval(%w(...))*"")` 把整条链还原并打印下一棒。
- **两条路线的取舍**：本 demo 用共享表 `Q` 换掉了嵌套与压缩——插入后不用重新压缩，程序都在 4 KB 上下，每一步都可直接读、直接跑；QR.rb 用嵌套 + 自引用 + 压缩把 128 种语言压进 13 KB，代价是每插入一种语言都要过一道转义约束检查，还要重新压缩。

## 年份口径与来源

统一口径：**首次公开发布（或首次出现）年份**。下表链接均于 2026-12-18 用 `web_fetch` 打开核对过。

| 语言 | 采用年份 | 口径与争议 | 核查来源 |
| --- | --- | --- | --- |
| C | 1972 | 语言诞生年（贝尔实验室，Dennis Ritchie）；1989 年才首次标准化（C89） | 维基百科 C (programming language) https://en.wikipedia.org/wiki/C_(programming_language) |
| Bash | 1989 | 1987 年开始编写，1989-06-08 发布 1.0 | 科普中国《bash》条目 https://www.kepuchina.cn/article/articleinfo?business_type=100&classify=0&ar_id=361317 |
| Java | 1995 | 1995 年 Sun 发布；JDK 1.0 于 1996 年 | Wikibooks: History of the Java programming language https://en.wikibooks.org/wiki/Java_Programming/History |
| JavaScript | 1995 | 1995-12-04 Netscape 发布；Java 同年 5 月先发布，所以同年内 Java 排前 | 百度百科 JavaScript 条目 https://baike.baidu.com/item/JavaScript/321142 |
| Go | 2009 | 2009-11-10 开源发布 | go.dev/blog/1year https://go.dev/blog/1year |

## 没进环的语言、诚实边界、文件

- 本机其他可用语言（C++、R、F#、PowerShell、Rust、TypeScript/Deno）按同一规则插入即可：补一对 `pre`/`post` 模板，共享表 `Q` 统一重算，环结构不变。为了每一步读得完，demo 只保留 5 种语言。
- 本机不可用：Python（`python` / `python3` 是 WindowsApps 占位 stub，退出码 9009）、Ruby、PHP、Perl、Lua 等；更早的 Fortran、Lisp 也没有实现。
- **这是共享表路线，不是压缩路线**：每个程序都带同一张表 `Q`，闭环靠“表 + 索引”而不是 `eval`/自引用。`QR.rb` 的 13 KB、128 种语言来自仓库源码与文档，本机没有 Ruby，未运行那 128 步。
- 只在 Windows 实测；C 用 `_setmode` 把 stdout 切到二进制模式。
- 文件：`langs.mjs`（5 种语言元数据、模板、`buildRingSources(order)`）、`build.mjs`（生成指定顺序的环）、`run.mjs`（6 个阶段、逐跳比对、写 `run/report.json`）、`steps/` 与 `run/`（生成物，已 gitignore）。
