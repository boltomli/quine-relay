# 视频 2：《在自打印里插进一种语言》（原版机制版）

> 状态：2026-12-19 回归原版 `QR.rb` 主线重做（HTML 与文本阶段）。此前第二版（插入操作 demo 主线）与第三版（并入“Q 表是否必要”四方案对比 + Chrono-Relay 预告）被否定：自造 demo 与年代链偏离了仓库原版机制。旧版文字保留在 git 历史；Q 表研究保留在 `plans/q-table-necessity.md`（历史归档，非原版机制，不参与视频 2 主线）；旧 `demo/chrono-relay` 5 语言原型与 `demo/qfree-ring` 目录已清理，合并后的 `demo/chrono-relay/` 仅作独立玩法 demo。旧版《128 层套娃》（190 秒）仍是更早的归档版本。
>
> 制作进度：228 秒 / 5 章 / 6,840 帧的 HTML + Canvas 分镜已重写完成，源码在 `video/insert-language/`（`index.html`、`extract-data.mjs`、`render.mjs`、`script.md`）；`measurements.json` 已移除。**按当前阶段要求：只打磨文本和 HTML，不导出成片 MP4。**

## 1. 定位

- **主题**：只讲仓库原版 `mame/quine-relay` 的真实机制，以及一个操作——**在自打印里插进一种语言**。
- **主线**：一个 13,664 字节的 `QR.rb` 打印出 128 种语言的接力环，最后一棒又打印回逐字节相同的 `QR.rb`；环不是按年份排的清单，而是 90 段带 `PREV` 洞的模板由内向外折叠出来的。插入一种新语言，就是再写一个 `CodeGen` 子类、多折叠一层、多过一道 `check`，再重跑压缩，环从 128 棒变 129 棒仍然闭合。
- **不替换原版**：自造的共享表 Q 演示、无 Q 原型、Chrono-Relay 年代链不作为原版机制呈现，也不进本片与站点主叙事。
- **不做成片**：当前阶段只交付文本（`script.md` / 本规划 / 站点文案）与 HTML 分镜（`index.html`），并用抽帧做目视验证；MP4 导出留到之后有需要时。

## 2. 原版机制（事实基础，全部有源码依据）

### 2.1 每一棒是带洞的模板

- 每种语言（或一组语言）是 `src/code-gen.rb` 里的一个 `class <name> < CodeGen` 子类：`File` / `Cmd` 描述如何生成并运行文件，`Code`（或 `def code` 方法）是一段带 `PREV` 占位符的模板；把 `PREV` 换成下一棒完整源码（必要时转义，如 Rust 的 `E[PREV]`、Scala 的 `f(PREV,196)`），就得到“打印下一棒”的程序。
- 代表：`class Rust`（:1760，`Code = %q(%(fn main(){print!("{}",#{E[PREV]})}))`）、`class Scala`（:1740，19 行，分块 + `f(PREV,196)`）、`class Promela`（:121）、`class Pascal`（:248）。
- `CodeGen.inherited`（:17）在类定义时登记子类；`gen_step`（:21）把每个子类变成带 `name` / `file` / `cmd` / `code` / `check` 的步骤。

### 2.2 折叠：91 个类，90 段模板，128 棒

- `src/code-gen.rb` 里共 **91 个** `class <name> < CodeGen` 子类（含末尾代表 `QR.rb` 自身的 `Ruby_`）；`GenSteps = CodeGen::List.map {|s| s.gen_step }`（:1777）是整条链的模板表。
- `src/QR.rb.gen.rb` :6–10：

  ```ruby
  s =
    gen_prologue_2 + ?; +
    GenSteps[0..-2].inject('"eval$s=%q(#$s)"') do |code, gen_step|
      gen_step.code.sub("PREV") { "check[#{ gen_step.name.dump },#{ code },:check_end]".chomp }
    end
  ```

  `GenSteps[0..-2]` 取 90 段模板（排除 `Ruby_` 自己），从自引用种子 `"eval$s=%q(#$s)"` 开始由内向外折叠；每个 `PREV` 洞先被包成 `check[<name>,<code>,:check_end]` 再填进去。
- 90 段模板覆盖 `Makefile` 里的 128 步（首步 Ruby → Rust / `QR.rs`，末步 REXX → Ruby / `QR2.rb`）：有的子类一次串起多种语言，例如 `Python_R_Ratfor_Rc_REXX` 覆盖 Python → R → Ratfor → rc → REXX 5 棒，所以**不是“127 层”**。
- 种子 `"eval$s=%q(#$s)"` 是双引号字符串：求值时 `#$s` 把外层程序自己的正文 `$s` 插进来，于是最内层步骤打印的就是外层程序本身，绕完一圈最后一棒打印回 `QR.rb`。

### 2.3 check 与自检

- 生成时：每个 `PREV` 洞被包成 `check[...]`；`check` 是每种语言对“下一棒全文能否合法放进自己的字面量”的约束，例如：
  - PostScript（:150）：`raise unless prev.match?(PARENS)`——`(...)` 字面量会数括号；
  - Promela（:130）：`raise unless prev.end_with?(?#)`——spin 会在行尾追加 `"1 process created"`；
  - Scala（:1756）：`prev.scan(/.{1,#{ 196 * 255 }}/m){ raise if $&.bytesize > 65535 }`——JVM 常量池单项 ≤ 65,535 B；
  - Python→R→Ratfor→rc→REXX（:117）：`raise unless prev.bytes.all? {|c| c < 128 }`——只能含 ASCII；
  - Pascal（:256）：`raise if prev =~ /['\n]/`——直接放进单引号字面量；
  - Parser3（:269）：`$`、`^` 特殊含义与方括号转义约束。
- 写文件前：`hooked = s` 之后 `s = s.gsub(/check\[...|,:check_end\]/, "")`（:23–24）把钩子剥掉，只留下被检查过的源码。
- 写完后：`run_check(...)`（:138，定义在 :12–20）按 `GenSteps` 重放整条链，`raise if step.name != name` 并调用 `step.check.call(prev)`，确认每一棒都打印出预期的下一棒。

### 2.4 压缩：从 4.69 MB 压回 13,664 字节

- 中间程序（`video/nested-dolls/spoiler-tree.json` 快照，128 个生成物）：最大 `QR.ook` 4,694,210 B，其次 `QR.sq` 4,488,836、`QR.spl` 3,448,496、`QR.mid` 3,296,978；第一棒 `QR.rs` 1,159,912 B；最后的 `QR.rb` 只剩 13,664 B。
- 三道工序：
  1. `ABBREV`（`src/QR.rb.gen.rb` :54）12 项：~ 空格、&#96; 反斜杠、K print、J #{、Y &#96; 反引号、H in、^ ~maH()、X ]}、Z .gsub、G write、U JE[、! for；运行时用 ``gsub(/[!GHJKUXYZ^`~]/) { 还原表[$&.ord % 86 % 20] }``（`n=86, m=20`，16 槽还原表）。
  2. `rp`（`src/code-gen.rb` :76）朴素 Re-Pair 字节对压缩。
  3. `src/QR.rb.gen.rb` :108 起读入 `uroboros.txt`，把 59×211 的 `#` 模板扩成 61×223 网格：9,888 个 `#` 洞塞代码、3,715 个空格、61 个换行；**9,888 + 3,715 + 61 = 13,664 B**。
- `QR.rb` 规格（git LF 规范内容）：13,664 B / 61 行 / 223 列 / sha256 前缀 `01424c50ff47`；Windows CRLF 副本 13,725 B 只是行尾差异，不作亮点、影片只提 LF 规范值。

### 2.5 插入一种语言 = 五步

1. 写 `class X < CodeGen`：`File` / `Cmd` / `Code` 里留 `PREV`，按需写 `def check(prev)`。
2. 放进 `CodeGen::List` / `GenSteps` 顺序里——插入位置由类的定义顺序决定，不按年份。
3. 重新 `inject` 折叠：90 → 91 段模板，新的 `check` 钩子包上一层。
4. `run_check` 重放整条链，确认每棒合法。
5. 重跑 `ABBREV` / `rp` / `uroboros.txt` 挖洞，写回新的 `QR.rb`；运行方式不变（`ruby QR.rb > QR.rs → rustc QR.rs … → QR2.rb = QR.rb`），128 棒变 129 棒，最后一棒仍打印回 `QR.rb`。

## 3. 结构、分镜与时间码（228 秒，30 fps，5 章，静音字幕）

| 章 | 时间 | 标题 | 内容 |
| --- | --- | --- | --- |
| 序 | 0:00–0:20 | 一个文件咬回自己 | 真实 `QR.rb` 文件卡（13,664 B · 61 行 · 223 列 · sha256 `01424c50ff47`、前两行代码、高亮 `eval$s=%q(eval(%w(`）→ 落题 → 128 点环推进（中心真实 `STEP nnn / 128`、`from → to`、`target · size B`） |
| 01 | 0:20–1:16 | 环是套出来的 | c11（20–37）`class Rust` / `class Scala` 真模板与链卡；c12（37–55）`inject` 折叠 5 行、自引用种子、90 段模板说明 + 最外 4 层嵌套动画；c13（55–76）`check[...]` 钩子、写文件前剥离、`run_check` 重放（右侧 :12–20 函数体） |
| 02 | 1:16–2:22 | 插入一种语言 | c21（76–96）结构骨架 + `inherited` :17 + `GenSteps` :1777 + 真实 `class Pascal` 筛选行；c22（96–119）`inject` 再折叠一次 + A / X / B 盒图（`check["X",B,:check_end]`）；c23（119–142）六门真实 `check` 卡（PostScript :150、Promela :130、Scala :1756、Python→R→Ratfor→rc→REXX :117、Pascal :256、Parser3 :269）+ “check 不过 → raise”横幅 |
| 03 | 2:22–3:14 | 塞进 13.7 KB | c31（142–160）中间程序大小条形图（`QR.ook` 4.69 MB → `QR.sq` 4.49 MB → `QR.spl` 3.45 MB → `QR.rb` 13.7 KB）与三道工序；c32（160–178）`ABBREV` 12 项表 + `ord % 86 % 20` 公式；c33（178–194）真实 61×223 洞阵图 + 账本（9,888 / 3,715 / 61）与等式 |
| 04 | 3:14–3:48 | 咬回自己 | c41（194–214）四步卡（写模板 / 过 check / 再折叠 90 → 91 段 / 再压缩）+ 129 点环示意（插入 X）+ 4 条要点；c42（214–228）片尾标题、`Based on mame/quine-relay`、MIT 署名、源码阅读声明 |

字幕 23 条（中英）、时间码与每条对应画面见 `video/insert-language/script.md` 第 4 节；唯一时间源在 `extract-data.mjs` 的 `SUBS`。

## 4. 证据与数据来源

- `video/insert-language/extract-data.mjs` 直接读取并断言：`QR.rb`（LF 归一化 13,664 B / 61 行 / 223 列 / sha12 `01424c50ff47`）、`Makefile`（128 步链连续）、`video/nested-dolls/spoiler-tree.json`（128 个生成物真实大小）、`src/code-gen.rb`（模板片段、6 个 `check` 代码行与行号、91 个 `CodeGen` 子类、`GenSteps`、`rp` 辅助）、`src/QR.rb.gen.rb`（inject 折叠、strip、run_check、ABBREV、uroboros.txt 挖洞）、`src/uroboros.txt`（59×211 → 61×223，9,888 洞 / 3,715 空格 / 61 换行 / 13,664 B，并验证非 `#` 格在 `QR.rb` 里都是空格）。
- 断言失败即构建失败（`node site/build.mjs` 会依次跑三个场景的 `extract-data.mjs`）。数据写入 `data.js`（`window.ILI`）与 `out/insert-language.srt`，均被 gitignore。
- **本机无 Ruby**：没有运行 `QR.rb` 的 128 步，也没有运行 `src/*.gen.rb`；影片所有内容为仓库源码阅读，带文件路径与行号，片头、片尾与 `script.md` 均明确标注。

## 5. 明确不做什么

- 不排 128 个语言清单、不逐一介绍语言；128 以“90 段模板折叠 + 多语言子类”的结果出现。
- 不再讲自造共享表 Q / 无 Q 原型 / Chrono-Relay 年代叙事，也不把它们当作 `QR.rb` 的机制；Q 表研究只保留在 `plans/q-table-necessity.md`（历史归档），合并后的 `demo/chrono-relay/` 仅作独立玩法 demo，不参与视频 2 主线。
- 不说“127 层 / 127 段模板”；正确数是 91 个 `CodeGen` 子类、90 段折叠模板、128 棒。
- 不把 Windows CRLF 的 13,725 B 当亮点；规范值统一为 LF 的 13,664 B。
- 当前阶段不导出成片 MP4、不生成配乐；只做文本与 HTML 打磨。

## 6. 验收标准

- `node video/insert-language/extract-data.mjs` 通过（打印 `OK steps=128 qr=13664B/61L/223C sha=01424c50ff47 templates=4 checks=6 abbrev=12 (86/20) holes=9888 spaces=3715 largest=QR.ook:4694210 subs=23 chapters=5`）。
- `node video/insert-language/render.mjs --stills ...` 抽帧目视：关键帧无文字重叠、截断或溢出；章节边界正常；字幕与画面不冲突。
- `node site/build.mjs` 通过，`site/dist/scenes/insert-language/index.html` 与源码一致。
- `script.md`、本规划、`plans/README.md`、`site/series.js`、`site/README.md` 的数字、时长（228 s）、标题（《在自打印里插进一种语言》）与原版机制叙述一致；站点不再出现 Q 表四方案 / Chrono-Relay 预告作为视频 2 主线的内容。
- 不写代码的人看完能复述：环是 90 段带 `PREV` 模板由 `inject` 从自引用种子套起来的；每层有 `check` 钩子，写文件前剥掉，`run_check` 重放；插入一种语言 = 写一个 `CodeGen` 子类、多折叠一层、多过一道 `check`、重跑压缩，128 → 129 棒仍闭合；`QR.rb` 靠 `ABBREV` / Re-Pair / `uroboros.txt` 三道工序压到 13,664 字节。
- 技术正确性：所有数字与代码片段能在仓库原文件中按标注行号找到；无 Ruby 的边界在片尾明确说明。

## 7. 风险与后续

- `QR.rb` 细节依赖仓库版本：所有片段与行号由 `extract-data.mjs` 断言锁定，上游变化会直接暴露。
- 本机无 Ruby，无法实际运行 128 步：保持“源码阅读”标注，不声称跑过。
- 后续如用户要求出片：运行 `node video/insert-language/render.mjs` 导出 MP4（约 26 MB）；成片不入库。
- 历史归档（Q 表研究、两个 demo、旧版嵌套套娃场景）是否最终删除，另行决定，不擅自删除。
