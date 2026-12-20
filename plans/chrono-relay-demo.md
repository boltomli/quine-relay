# 下一个按年代排列的小 Demo 规划（Chrono-Relay 2）

> **仅规划，不含实现。** 对应《128 层套娃》片尾预告「下一步：年代重排 · 换介质接力 / 敬请期待」。
> 现有 `demo/chrono-relay/` 是早期原型（共享表 Q，5 语言：C 1972 → Bash 1989 → Java 1995 → JavaScript 1995 → Go 2009，已标「历史原型 · 非原版机制」）；本文规划的是下一支**按语言首次出现年份排列的小 demo**，建议新建 `demo/chrono-relay-2/`，不改动旧原型、`QR.rb` 及任何生成物。

## 1. 目标与边界

- **一句话**：用 10–12 种跨年代语言组成真正可运行的闭环——每种语言打印下一棒完整源码，最后一棒打印回第一棒；所有棒按首次出现年份排序，跑完得到一张「环形编程史」实测表。
- **可运行**：每一步真实执行，stdout 与下一棒源码逐字节比较；最后一棒与第一棒闭合；再跑第二圈验证稳定。任何一跳不一致退出码 1。
- **可读**：每个程序几百行以内，纯 ASCII + LF，源码直接能读；不追求 13 KB 压缩。
- **机制建议（推荐）**：沿用 `demo/chrono-relay` 的共享表 Q（每个程序携带同一张 hex 模板表，按索引取下一棒 `pre`/`post` 并原样打印）；插入一种语言只补一对 `pre`/`post`，环结构不变。明确标注这是**玩法 demo**路线，不冒充原版 `QR.rb` 的嵌套 + 压缩机制。
- **可选第二层**：若要「原版机制味」的年代重排，需重写 `CodeGen` 风格的 PREV 模板 + check 钩子 + 压缩流程，工程量高，放到独立 Phase 2 再评估，不阻塞小 demo。
- **「换介质」作为加分项**：在纯文本闭环之外，优先挑 1 个本地已有工具链的介质语言做彩蛋（PostScript / XSLT；Piet PNG、Ook!、Whitespace、Shakespeare 等需要额外解释器，放更后）。
- **年份口径**：统一采用「首次公开发布 / 首次出现年份」，同年内按发布先后排；**文中所有年份都是规划初值，实施前必须逐条用权威来源核实并把链接写进 `langs.mjs` / README**（沿用旧 demo 的 `年份口径与来源` 表）。

## 2. 推荐语言清单

### 2.1 零安装 MVP（8 棒，本机现在就能跑）

全部已在本机安装，无需新增依赖；跑通后即可出第一版闭环与视频素材。

| 年份（待核实） | 语言 | 本机可执行 / 版本 | 在环里的角色 / 趣味点 | 模板要点与风险 |
| --- | --- | --- | --- | --- |
| 1972 | C | `/usr/bin/clang` 21.0.0；`zig cc` 0.15.2 | 系统语言起点；hex 解码 + `fwrite`（旧 demo 已有） | 旧 `cTemplate` 用了 Windows 的 `<io.h>` / `_setmode`，macOS 需改 POSIX 版本（二进制 stdout 默认即为二进制） |
| 1977 | AWK | `/usr/bin/awk`（BSD awk，20200816） | 文本处理老将；`BEGIN{...}`、`printf "%c"` 逐字节输出 | BSD awk 不支持 gawk 扩展；不要在 printf 末尾自动加换行 |
| 1987 | Perl 5 | `/usr/bin/perl` 5.34.1 | 实用主义脚本；`pack("H*", hex)` 一行还原 | `binmode STDOUT` 确保按字节输出 |
| 1989 | Bash | `/bin/bash` 3.2.57 | shell 元老；`${q//|/ }` 拆表 + `printf '%b'` | macOS 自带 Bash 3.2，没有关联数组等新特性；旧模板需在 Bash 3.2 下实测 |
| 1991 | Python 3 | `/usr/bin/python3` 3.9.6 | 易读脚本；`bytes.fromhex` + `sys.stdout.buffer.write` | 系统 Python 3.9 偏旧，模板保持 3.8+ 兼容；避免 `print` 自动换行 |
| 1995 | Ruby | `/usr/bin/ruby` 2.6.10 | 与原版 QR.rb 同语言；`[hex].pack("H*")` | 2.6 语法兼容；本机实测 `ruby QR.rb` 可输出 1,159,912 B（与 `QR.rs` 大小一致） |
| 2009 | Go | `/opt/homebrew/bin/go` 1.27.5 | 现代编译型；`encoding/hex` + `strings.Split`（旧 demo 已有） | 首编略慢（1–2 s 级）；`os.Stdout.Write` 无额外换行 |
| 2010 | Rust | `/Users/l/.cargo/bin/rustc` 1.100.1 | 现代系统语言；手写 hex 解码 + `stdout().write_all` | 编译 1–2 s，无外部 crate；Rust 首次出现 2010、1.0 发布于 2015，年份口径需注明 |

建议的 8 棒闭环顺序：`C → AWK → Perl 5 → Bash → Python 3 → Ruby → Go → Rust → C`（1972 → 2010）。
快速替代/增补（同样已装）：1985 C++（clang++）、1988 Tcl（tclsh 8.5，注意 8.5 没有 `binary encode`，需用 `format %c` 循环）、1995 JavaScript（node 26 / bun 1.5）、2014 Swift（swiftc 6.4.4）、2016 Zig（0.15.2，API 变动快）。

### 2.2 扩展主环（+4 棒 = 12 棒闭环，推荐目标）

| 年份（待核实） | 语言 | 本机可用性 | 获取方式 | 趣味点 / 备注 |
| --- | --- | --- | --- | --- |
| 1958 | Lisp（Common Lisp / SBCL） | 未装 | `brew install sbcl`（brew 可查） | 最早的高级语言与括号美学；`write-string` / `parse-integer`；注意引号与列表转义。年份按 Lisp 1958 记，实现用 SBCL/Common Lisp，需在 README 注明 |
| 1984（约） | PostScript | **已装** Ghostscript 10.08.1（`gs`） | 无需安装 | **换介质彩蛋**：页面描述语言。`gs -q -dNODISPLAY -dBATCH file.ps` 可用；需先验证 hex string 转字节后用 `print` 能否逐字节、无附加换行输出 |
| 1993 | Lua | 未装 | `brew install lua`（小体积） | 轻量嵌入式脚本；`gsub("%x%x", ...)` 解码、`io.write` 输出 |
| 2014 | Swift | **已装** Swift 6.4.4（`swiftc`） | 无需安装（Xcode） | Apple 生态现代编译语言；`FileHandle.standardOutput.write`；`swiftc` 编译几秒，可接受 |

最终 12 棒候选：`Lisp 1958 → C 1972 → AWK 1977 → PostScript 1984 → Perl 5 1987 → Bash 1989 → Python 3 1991 → Lua 1993 → Ruby 1995 → Go 2009 → Rust 2010 → Swift 2014 → 回到 Lisp`。
这样 1950s / 70s / 80s / 90s / 2000s–2010s 每段都有记忆点，只有 2 个 brew 安装（sbcl、lua），其余全在本机。若想保留旧 demo 的 Java / JavaScript 记忆点，可用 Java（`brew install openjdk`）替换 Swift 或作为 13 棒可选分支。

### 2.3 更大候选池（一句话评估）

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

- **目录**：`demo/chrono-relay-2/`（保留 `demo/chrono-relay/` 不动），生成物 `steps/`、`run/` 继续被 `.gitignore` 忽略（已有 `/demo/*/steps/` 与 `/demo/*/run/` 规则）。
- **文件**：
  - `langs.mjs`：语言元数据（`key / name / year / yearSource / file / template`）与 `buildRingSources(order)`；每个新的 `template(next)` 提供 `pre` + `post`。
  - `build.mjs`：只生成环源码到 `steps/`。
  - `run.mjs`：按阶段运行（见下）、逐跳比对字节、写 `run/report.json`（含 `platform`、`node` 版本、每个语言的运行时版本、耗时）。
  - `doctor.mjs`（新增）：检查所需命令/版本，缺失时打印 `brew install ...` 提示；不自动安装。
  - `README.md`：语言表、年份来源链接、运行方式、诚实边界（共享表路线，非原版机制）。
- **阶段划分**：
  1. **M0**：8 棒零安装环（§2.1），先跑通全闭合 + 第二圈。
  2. **M1**：加 Lisp、Lua、Swift（1 条 brew：sbcl + lua）→ 11–12 棒。
  3. **M2**：PostScript 换介质彩蛋（先独立做一个小原型验证 `gs` 的逐字节 stdout）。
  4. **M3（可选）**：Java/JavaScript 保留、或 XSLT / gnuplot / Piet（需容器）等。
- **技术约定**：
  - 所有生成源码纯 ASCII（0x20–0x7E）+ LF 结尾，沿用 `checkSource` 断言；
  - 每个程序用自己语言的「二进制/无额外换行」写法输出，避免语言自动加换行；
  - 模板里的 `next` 索引按环顺序计算，与旧 demo 相同（`2*next` 与 `2*next+1`）；
  - 年份、源码大小、sha256、耗时写入报告，方便做图/视频素材；
  - 旧 `demo/chrono-relay/run.mjs` 里的 C 模板是 Windows 版（`<io.h>`、`_setmode`），新 demo 需按 POSIX 重写；旧原型不修改，保留为历史归档。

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

### 4.3 PATH 与优先级观察

当前 PATH 顺序里 `/Users/l/.minimax/bin`、`/Users/l/.cargo/bin`、`/opt/homebrew/bin` 在 `/usr/bin` 之前；但 Ruby / Python 目前只有 `/usr/bin` 系统版本。若之后用 `mise`/`brew` 安装新版，建议在项目内固定版本并确认 `which ruby` / `which python3` 指向符合预期，避免「命令行与脚本用的不是同一个解释器」。

## 5. 如何更好地维护本地编程环境（建议）

1. **用 Brewfile 声明 demo 依赖，一键复现**
   - 在仓库新建 `Brewfile`（或 `demo/chrono-relay-2/Brewfile`），只列 demo 需要的公式：`node`、`bun`、`python@3.13`、`ruby`、`go`、`rust`、`lua`、`openjdk`、`sbcl`、`ghostscript`、`imagemagick`、`ffmpeg`、`mise` 等（按需取舍，不要把 128 种全装到宿主机）。
   - 安装：`brew bundle --file Brewfile`；升级前先 `brew outdated`；提交 Brewfile 让环境变化可 diff、可回滚。
2. **用 mise（或现有 fnm + uv）锁定项目运行时版本**
   - `brew install mise`（已确认在 brew 中），项目根放 `mise.toml` 固定 Node 26 / Python 3.13 / Ruby 3.x / Go 1.27 / Rust 1.100 等；或保留 `fnm`（Node）与 `uv`（Python）并加 `.tool-versions` / `.node-version` / `.python-version`。
   - 不要把 macOS 系统 Ruby 2.6 / Python 3.9 当项目默认；但它们可用于验证「老版本兼容」。
   - 用 `uv tool` / `uvx` 管理 Python 小工具，避免 `pip install --user` 污染系统环境；Node 侧用 npm local / npx，不全局装包。
3. **重型 / 奇观语言放容器或 UTM，不污染宿主机**
   - 完整 128 步与 `vendor/` 依赖：用仓库 `Dockerfile`（Ubuntu 26.04）在容器/VM 里构建；本机没有 Docker CLI，可选：
     - `brew install lima docker` 或 `brew install colima docker`（本机已有 Homebrew；两者均在 brew 可查），或
     - 直接用已装的 UTM.app 建一台 Ubuntu 26.04 arm64 VM，装 Docker 或直接 apt 安装 `Dockerfile` 中需要的语言包。
   - Chrono-Relay 小 demo 的 12 棒建议**宿主原生**跑（速度快、输出可复现）；容器只用于偶尔验证 Fortran/COBOL/Octave/Piet 等重工具链。
4. **写一个 doctor / 环境自检脚本**
   - 例如 `demo/chrono-relay-2/doctor.mjs`（规划中）：检查每个语言命令是否存在、版本是否符合预期，缺失时打印对应 `brew install` / `apt-get install` 建议；把 `platform`、node 版本、各语言版本写入 `run/report.json`。
   - 这样换机器或别人复现时，看一份报告就知道环境差异，而不是靠猜。
5. **把工具版本写进文档与报告，确定「谁跑过」**
   - 现有 `demo/chrono-relay/README.md` 的实测环境还是 2026-12-18 的 Windows（win32、node v22.22.3）；建议新 demo 的 README 写明当前 macOS 实测版本，并在每次 `run.mjs` 输出里记录版本/平台/耗时。
   - 视频/文章引用数字时，注明生成日期与环境；年份来源单独列链接。
6. **保持仓库干净、注意 macOS 元数据**
   - 当前工作区有大量 `._*` AppleDouble 文件未跟踪；建议把 `.DS_Store`、`._*` 加入 `.gitignore`，并用 `dot_clean .`（或 `find . -name '._*' -delete`）清理。`steps/` / `run/` / `out/` 已在 `.gitignore` 中。
   - 不 `sudo gem install` / `sudo pip install`；`brew cleanup` + `brew autoremove` 定期清理；保留 Xcode 命令行工具（已装 Xcode.app）。
7. **CI 兜底（未来可选）**
   - 给 `demo/chrono-relay-2/run.mjs` 加一个 GitHub Actions job（ubuntu-latest 上 apt 安装 `gcc gawk perl bash python3 ruby golang rustc lua5.4 sbcl ghostscript`），每次 push 跑一遍闭环，防止「只在作者机器上能跑」。
8. **升级节奏**
   - 录制/截图前不随意 `brew upgrade`；先锁版本、跑 `doctor.mjs` + `run.mjs`；升级后对比 `run/report.json` 的字节与 sha256。

## 6. 待拍板问题 / 下一步

1. **是否采用 `demo/chrono-relay-2/` + 共享表 Q 路线？** 推荐：是；旧 `demo/chrono-relay/` 保留为历史原型，不改动。
2. **第一版做到哪**：建议先做零安装 8 棒 MVP（C → AWK → Perl → Bash → Python → Ruby → Go → Rust），跑通后再用 `brew install sbcl lua` 扩到 12 棒。
3. **是否把 PostScript 作为「换介质」彩蛋**：本机有 `gs`，可以低成本尝试；若 `gs` stdout 行为不符合逐字节要求，则只做视觉展示、不进闭环。
4. **年份核实**：实施前用权威来源（语言官网 / 标准文档 / 百科）逐条核实并写入来源链接；本文年份仅作选型参考。
5. **是否允许安装 brew 包**：M1 需要 `sbcl`、`lua`（以及可选的 `openjdk`/`php` 等）；如暂不安装，先以 8 棒零安装版为准。
6. **是否需要一个「年代轴环形图」静态页/海报**：可作为 demo 的副产品（HTML/SVG），但不在本轮实现范围。
