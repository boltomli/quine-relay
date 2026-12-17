# 玩法 Remix 手册：路径、拓扑、介质与重排

基于 quine-relay 的公式做"类似的玩法"脑暴，并给出重排可行性的技术依据与推荐优先级。**本文件只是规划，不含实现。**

## 1. 先拆公式

原版可以拆成 7 个可替换的轴：

| 轴 | 原版做法 | 可玩的变化 |
| --- | --- | --- |
| 传递物 | 下一棒语言的源码文本 | 二进制、图片、乐谱、文档、配置、证明 |
| 包裹算子 | 模板字符串 + 转义 + 压缩 | 编译器宏、代码生成器、图像编码、音频编码、transpiler |
| 拓扑 | 单个 128 节点有向环 | 双环、星形、树/DAG、多声道、时空链、双向 |
| 约束 | 字符集、行长、字节上限、括号平衡 | 字节上限、禁引号、只许 ASCII、时间限制、可读性 |
| 顺序与取舍 | 作者按历史/编排排定 128 个节点 | 按年代重排并删减、按范式、按视觉奇观、按难度、按体积 |
| 介质与输出通道 | 源码文件 + stdout | PNG/Piet、PostScript/PDF、SVG、二维码、音频、wasm |
| 参与者 | 作者单人 | 社区接龙、解谜游戏玩家、LLM |

核心不变量：每个节点是"在载体 L 中执行，输出下一节点"的一步；整圈跑完后状态回到起点（不动点）。

## 2. 玩法方向池

### A. 路径与顺序（Routing & Ordering）

- **A1 Chrono-Relay（年代环）**：从 128 种里挑跨年代代表（约 24–40 个，不要求全留），按语言首次出现的年代重排成环，做成"一条环形编程史"。可衍生：年代轴环形图（海报/视频章节）、年代版 `QR.rb` 变体。
  - 最小原型：先做纯图示版（只排环、标注年代），确认相邻兼容后再尝试生成真实源码
  - 注意：所有年份在实施前须用权威来源核实并记录出处，规划阶段不写死年份
- **A2 Relay Lite（教学短环）**：7–10 个易装语言（优先能装进一个容器/工作坊环境的）组成闭环，用于现场 demo 与教学；可自定义起点/终点
- **A3 范式巡礼 / 难度曲线 / 奇观排序**：函数式→逻辑式→命令式→esolang→文档/视觉；或从"普通文本"逐步升级到"图片、乐谱"再回到普通文本
- **A4 删减替换**：借助 `src/code-gen-pool.rb` 的候选池（当前放了 Zig、Elvish、Hare、Maxima、CLIPS、Racket、newLISP，用 `After`/`Obsoletes` 插入或替换节点），做"年度换血版"或"最小依赖版"

### B. 拓扑（Topology）

- **B1 短环 / 双环互生**：A↔B 两语言乒乓，或 3–5 语言迷你环——最适合做视频演示和入门练习
- **B2 星形 Hub**：根程序输出 N 个独立程序，每个都能各自打印回根（1→N→1）
- **B3 接力树 / DAG**：一步输出 2 个子程序，下层各自再展开……叶子回到根，形成自复制树或分形；可用 DAG 合流减少重复
- **B4 多声道卡农（polyglot）**：同一份 polyglot 文件被 N 个解释器运行，各自输出不同的下一环，最后汇合——"卡农式 quine"
- **B5 时空拓扑**：
  - Git 链：每个 commit 放入下一环源码/产物，环在提交历史里闭合
  - 定时链：cron/CI 每天生成下一环
  - 服务链：HTTP 服务 A 的响应体是服务 B 的源码，B 的响应又生成……
  - 文件自改写：程序链式改写磁盘上的下一棒文件
- **B6 非文本执行环境**：Befunge 2D 地图、Piet 图、Conway Life、Excel 公式、Minecraft 红石——表演性强、工程量偏大
- **B7 双向 / 逆向**：正向生成下一环，反向还能解析/反编译回上一环；或做成可逆 quine

### C. 介质（Media / Channel）

- **C1 跨介质接力**：把"语言"换成"载体"：Ruby 源码 → SVG → XSLT → PostScript/PDF → Piet PNG → … → 回到 Ruby；从原链已有的 PHP→Piet PNG、Octave→Ook! 延伸。成品可当"可执行的画作"展览
- **C2 海报 / 印刷 relay**：每一步的输出都是一张可读的设计稿/海报，最后一步回到原始海报
- **C3 二维码 relay**：源码编码成二维码 PNG → 下一步解码执行 → …… → 最后仍解码回原源码（纯视觉、天然适合拍视频）
- **C4 声音 relay / 声音映射**：
  - 真 relay：LilyPond / ABC 记谱 / MIDI 作为中间节点（乐器/合成器"执行"记谱输出下一棒）
  - 轻量版：把 128 个语言节点映射为 128 个音符/节拍的循环卡农（偏传播与音画作品，不要求可执行）
- **C5 二进制介质**：wasm 二进制、机器码、文件系统镜像等把源码藏进二进制

### D. 约束与游戏化

- **D1 解谜游戏《Close the Ring》**：给玩家 6–10 个真实"壳模板"和约束（允许字符集、行长、禁引号、必须转义哪些字符），让玩家排顺序并填转义，把环接回起点；可做 Web 小游戏，判题逻辑参考 `src/test.rb` 的 round-trip 思路
- **D2 社区接龙**：沿用上游"候选池 + PR 加一个 `CodeGen` + CI round-trip 检查"模式；设榜单：最长环、最小体积、最奇怪介质、最快运行
- **D3 LLM Relay Bench**：给模型（语言 L，上一步源码 PREV），要求写出"在 L 下输出 PREV"的程序；用真实解释器或轻量校验自动判分，统计最长连续成功链。既是 benchmark，也可做成"AI 能不能接住第 N 棒"的节目
- **D4 Quine Golf / 压缩赛**：同一闭环比最小字节、最短代码、最少语言数、最低运行时间

## 3. 改顺序/换节点的可行性：先看约束

关键事实（均来自仓库源码）：

1. **顺序来自定义顺序**：`src/code-gen.rb` 中 `CodeGen` 子类的定义顺序决定链条（文件末尾 `GenSteps = CodeGen::List.map ...`、`RunSteps = CodeGen::List.reverse.flat_map ...`，约 1777–1778 行）；`src/code-gen-pool.rb` 在 `ALL=1` 时加载，用 `After`/`Obsoletes` 插入/替换节点（约 131–135 行）
2. **相邻兼容不是自动的**：每个 `CodeGen` 的 `check(prev)` 约束的是"上一步的输出"能否安全塞进本语言的壳。已见例子：
   - `Pike`、`PHP_Piet`、`Perl5`、`Perl6`、`Python_R_Ratfor_Rc_REXX` 对 `prev` 的字节范围/字符集有要求
   - `PostScript`、`Parser3` 要求括号或方括号平衡
   - `Promela` 要求 `prev` 以 `#` 结尾（解释器会追加提示文本，用注释吞掉）
   - `Rust`/`Scala` 等对长度、编码有隐含上限（Scala 见 JVM 65535 字节限制）
   - 也就是说：重排/换节点后，前驱产物变了，可能违反后继的 `check`，必须**重新验证每一对相邻节点**
3. **验证方法**：排好候选环后，逐对检查"前驱语言实际输出文本"是否满足后继的约束并跑通 round-trip——可参照 `src/test.rb`（对单个 GenStep 用短文本如 `Hello` 走完 `run_steps` 并比对输出）；全链则要重新生成 `QR.rb` 并跑通整条 `Makefile`
4. **当前环境跑不了**：本机没有 `ruby` 及那 128 种语言的编译器/解释器，也没有安装 vendor 里的构建依赖；真实校验需要 Docker 镜像（需构建、体积与耗时未测）或 WSL/Ubuntu。因此 Chrono-Relay 的第一步只能做"纸面环/图示"，生成真实变体留到有环境时
5. **不要手改生成物**：`QR.rb`、`Makefile`、`README.md`、`langs.png`、`Dockerfile`、CI 等都由 `src/*.gen.rb` 生成（入口 `src/Rakefile`）；实验放独立分支，不破坏 master 原始 128 链

## 4. Chrono-Relay 初步筛选池（年代一律待核实）

从现有 128 种中按"跨时代代表 + 可安装性 + 视觉/范式多样性"挑题，实施前逐条核实首次出现年份并写入来源，不写死未核实年份：

- 早期经典：Fortran 77、COBOL、ALGOL 68、Common Lisp、Scheme、Forth（仓库有 Forth/FORTRAN77/Cobol/ALGOL 68/Common Lisp/Scheme）
- 系统与脚本：C、Pascal、sed、Awk、bash、Perl 5、Tcl、Python、Ruby、Lua、PHP、JavaScript
- 函数式/逻辑：Scheme、Standard ML、Haskell、OCaml、Erlang、Prolog、Clojure、F#、Elixir、Lazy K
- 现代系统语言：Rust、Go、Swift、Kotlin、TypeScript（候选池：Zig）
- 文档/视觉/硬件：PostScript、XSLT、Makefile、CMake、Gnuplot、Asymptote、Verilog、Piet（PNG）、SVG?（若无则跳过）
- esolang：Brainfuck、Befunge、Whitespace、Shakespeare、Chef、Ook!、Thue、Unlambda、INTERCAL、LOLCODE、JSFuck、BLC8
- 规则：不要求全部保留；优先保证相邻约束可通过、年代叙事清晰、每段"时代"有 1 个记忆点

## 5. 评估矩阵与优先级

| 想法 | 视觉/传播 | 工程量 | 依赖 | 建议 |
| --- | --- | --- | --- | --- |
| Chrono-Relay 纸面/图示版 | 高 | 低 | 无（仅需核实年份） | **P0** |
| Relay Lite 教学短环 | 中 | 中 | 需 Docker/WSL 装少量语言 | **P0**（概念先做） |
| D1 解谜游戏《Close the Ring》 | 高 | 中 | 规则可先用简化校验 | **P0**（先做概念/关卡设计） |
| B1 短环/双环互生 | 中 | 低–中 | Ruby/少量语言 | P1 |
| B2 星形 Hub | 中 | 中 | 生成器 + 少量语言 | P1 |
| B3 接力树 / DAG | 高 | 中–高 | 生成器 + 真实验证 | P1 |
| C1/C3 跨介质 / 二维码 relay | 高 | 中 | PHP/GD、二维码工具 | P1 |
| D2 社区接龙机制 | 中 | 低（规则设计） | 无 | P1 |
| D3 LLM Relay Bench | 中 | 中 | 各语言运行环境或轻量校验 | P1 |
| B4 多声道 polyglot | 高 | 高 | 深度 polyglot 技巧 | P2 |
| B5 Git/定时/服务链 | 中 | 中 | 真环境运行 | P2 |
| C2 海报 relay | 高 | 更高 | 版式生成 + 真实验证 | P2 |
| C4 声音 relay | 高 | 中–高 | 记谱/合成工具 | P2（轻量声音映射可先做） |
| B6 硬件/游戏内执行 | 高 | 很高 | 外部平台 | P2 |
| B7 双向 relay、D4 极限挑战 | 中 | 高 | 深度研究 | P2 |

## 6. 建议的下一步

1. 先做 **Chrono-Relay 图示版**（纯 Markdown/SVG 概念草图 + 候选清单，年份核实后定稿）——同时给视频 2 提供素材
2. 做一个 **Relay Lite** 的最小可行环（3–5 个易装语言）验证交换链条的可行性（需要 WSL/Docker）
3. 或者把 **解谜游戏** 先做成纯规则/关卡设计，再决定是否写网页
4. 视频 1 与视频 2 按各自文档推进，共用数据提取与 Canvas 工具
