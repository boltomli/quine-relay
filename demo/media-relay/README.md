# Media Relay — 换介质接力 demo（8 棒，无共享表）

把「一棒」从「文本语言打印下一棒源码」扩展为「文档 / 图片 / 声音各自携带下一棒程序，按该介质的方式执行后打印下一棒源码」，最后回到 JavaScript 生成器闭合成环。8 棒之间用普通文本语言（Ruby / Python 3 / Perl 5）做呼吸位，介质不扎堆：

```
文本(JS 生成器) → 文档(PostScript) → 文本(Ruby) → 图片(Piet PNG)
→ 文本(Python 3) → 文档(XSLT) → 文本(Perl 5) → 音频(MIDI/Velato) → 回到 文本(JS 生成器)
```

基准代码库：**`boltomli/quine-relay` 的 `plan/videos-and-remix` 分支**（上游 `mame/quine-relay`，MIT License）。本 demo 独立于 `demo/chrono-relay/`（12 棒年代环），互不依赖、互不改动。

- **唯一实现：Q-free 环，没有共享表 Q。** 唯一的 JavaScript 生成器用 `f.toString()` 打印自身函数体，外面套回 `f=...;f()`；其余 7 棒都是字面包装器或介质包装器——把下一棒完整源码编进本介质程序，执行后打印出来。8/8 跳逐字节闭合，第二圈一致，源码合计 **80,908 B**（生成器 7,905 B，其余 8,510–16,731 B）。
- **PostScript 棒既是程序也是打印页**：同一份 `02_qr.ps` 在 `gs -dNODISPLAY -q` 下逐字节打印 `03_wrap.rb` 到 stdout，在 `gs -sDEVICE=pdfwrite` 下排成一张浅色横版单页 `02_qr.pdf`（1 页 792×612，页眉、8 棒环、整份 payload 与红色 `PRINTED BY gs` 印章都是 PS 指令画的）。
- **介质棒的模板来自原版 `src/code-gen.rb`**：`PostScript`（:141）、`PHP_Piet`（:166）、`XSLT`（:1458）、`Vala_Velato`（:1571），在本 demo 里重写成 Q-free 版本。`Makefile`（:427）与 AWK 不进主线，只保留为文档里的可选扩展棒；SVG 只作展示层，不当独立语言棒。
- 定位：**玩法 demo**，不是原版 `QR.rb` 的嵌套 + `ABBREV` / Re-Pair / `uroboros.txt` 压缩机制，不冒充原版；包装器比原版宽松（PS 转义括号、无压缩表），因此源码体积远大于 128 棒原版（13,664 B）。

## 环与实测

| 执行序 | 介质 | 棒 | 程序 | 执行命令 | 打印目标 | 输出字节 | sha256（前 12 位） | 耗时 | 结果 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | 文本 | JavaScript 生成器 | `01_gen.js` | `node 01_gen.js` | `02_qr.ps` | 16,731 | `75ed3aef0a71` | 41 ms | OK |
| 02 | 文档 | PostScript | `02_qr.ps` | `gs -dNODISPLAY -q 02_qr.ps`（stdout）；`gs -sDEVICE=pdfwrite 02_qr.ps -o 02_qr.pdf`（页面） | `03_wrap.rb` / `02_qr.pdf` | 10,657 | `072de0acbdd8` | gs 36 ms + pdfwrite 32 ms | OK |
| 03 | 文本 | Ruby | `03_wrap.rb` | `ruby 03_wrap.rb` | `04_qr.php` | 10,602 | `9f237a0551e6` | 20 ms | OK |
| 04 | 图片 | PHP → Piet PNG | `04_qr.php` → `04_qr.png` | `php 04_qr.php > 04_qr.png`，再 `npiet 04_qr.png` | `05_wrap.py` | 9,242 | `6c922322dbcb` | php 1130 ms + npiet 113 ms | OK |
| 05 | 文本 | Python 3 | `05_wrap.py` | `python3 05_wrap.py` | `06_qr.xslt` | 8,720 | `926b6606fc21` | 5 ms | OK |
| 06 | 文档 | XSLT | `06_qr.xslt` | `xsltproc 06_qr.xslt` | `07_wrap.pl` | 8,541 | `9ac6269a32c3` | 1 ms | OK |
| 07 | 文本 | Perl 5 | `07_wrap.pl` | `perl 07_wrap.pl` | `08_qr.vala` | 8,510 | `346c7288b50a` | 1 ms | OK |
| 08 | 音频 | Vala → MIDI → Velato | `08_qr.vala` → `08_qr.mid` | `valac -o 08_qr 08_qr.vala && ./08_qr > 08_qr.mid`，再 `mono vendor/local/bin/Vlt.exe /s 08_qr.mid && mono 08_qr.exe` | `01_gen.js`（闭合） | 7,905 | `b9d0bb03cf32` | valac 53 ms + MIDI 8 ms + Vlt.exe 73 ms + exe 20 ms | OK |

- 第二圈：生成的生成器再次打印 `02_qr.ps`（16,731 B，sha256 `75ed3aef0a71`），与第 1 跳一致。
- 介质结构校验：`04_qr.png` = **27728×128** 真彩 PNG（183,348 B，宽 = `strlen(05_wrap.py)*3+2`，高 128）；`02_qr.pdf` = **9,857 B**，单页 `/%PDF-/` 头尾完整、`/MediaBox [0 0 792 612]` 横版；`08_qr.mid` = **569,186 B**，format 0 / 1 track / division 480，track 长度 569,164 = `strlen(01_gen.js)*72+4`。
- 实测环境：`demo/media-relay/Dockerfile` 构建的 linux/arm64 容器（工具版本见 `toolchain.json`）。生成时间与完整数据见 `run/report.json`。

## 运行

三端同一套命令（macOS 用 Colima、Windows 用 Docker Desktop 的 WSL2 Linux 容器、Linux CI 直接跑）：

```sh
docker build -f demo/media-relay/Dockerfile -t media-relay .
docker run --rm media-relay node demo/media-relay/doctor.mjs     # 只检查工具是否存在并打印版本
docker run --rm media-relay node demo/media-relay/probe.mjs all  # P1 / P2：两个介质棒单测
docker run --rm media-relay node demo/media-relay/run.mjs        # P3：完整 8 棒环 + 第二圈
```

- 构建需要 **BuildKit（`docker buildx`）**：`demo/media-relay/Dockerfile.dockerignore` 只在 BuildKit 下生效（用来排除 `.git`、`video/`、`site/`、已生成的 `steps/`/`run/` 与 `._*` 等）。基础镜像按 tag + digest 双重固定。
- **Windows 前置**：必须用 Linux 容器（WSL2 后端）；文本文件须保持 LF 行尾，否则逐字节比对会失败。
- 镜像里不含宿主产物；`docker run --rm` 即用即弃。要取回 `run/` 产物（报告、PNG、MIDI）可用 `docker create` + `docker cp`，或只挂载 `demo/media-relay/run`（已被 `.gitignore` 忽略）。
- 不用容器时（L1 宿主/虚拟机直跑）：按 `env/packages.txt` 安装工具并执行 `make -C vendor "$PWD/vendor/local/bin/npiet" "$PWD/vendor/local/bin/Vlt.exe"`（`vendor/Makefile` 的目标是绝对路径），然后同样运行 `doctor.mjs` / `probe.mjs` / `run.mjs`。

### P1 / P2 介质单测

```sh
node demo/media-relay/probe.mjs p1   # 图片棒：PHP 写 128 行 PNG -> npiet 执行
node demo/media-relay/probe.mjs p2   # 音频棒：Vala 写 MIDI -> Vlt.exe 编译并运行
```

每个探针取生成器产出的真实该棒源码，只跑这一棒，检查输出与下一棒源码逐字节相等，并校验介质本身的结构不变量：PNG 签名 / IHDR / IEND / 宽高，MIDI `MThd` / format / tracks / division / track 长度。实测：P1 = php 1172 ms + npiet 125 ms，PNG 27728×128（183,348 B），输出 9,242 B 逐字节一致；P2 = valac 67 ms + MIDI 8 ms + Vlt.exe 81 ms + exe 22 ms，MIDI 569,186 B，输出 7,905 B 逐字节一致；均 OK。

## 机制与诚实标注

- **中心端点**：JavaScript 生成器 `f=(dump)=>{ ... };f()` 用 `f.toString()` 重造自身源码（`f=` + `f.toString()` + `;f()\n`）；`dump` 分支只是让 `run.mjs` / `probe.mjs` 拿到各棒预期源码做独立比对，生成器被当作程序执行时不带参数。
- **字面包装器**：Ruby / Perl 用 heredoc（自动避开冲突结束标记），Python 3 用 `sys.stdout.write(JSON.stringify(next))`。
- **文档包装器**：PostScript 把下一棒完整源码放进一个 PS 字符串（转义 `\`、`(`、`)`），开头 `dup print` 把同一份字节写进 stdout，其余指令在 792×612 横版浅色页面上排印标题、8 棒环、时间/字节信息、全文等宽排版与红色 `PRINTED BY gs` 印章；`gs -dNODISPLAY -q` 只打印源码（零绘制输出），`gs -sDEVICE=pdfwrite` 输出单页 `02_qr.pdf`。XSLT 用 `<?xml-stylesheet …?>` + `<output method='text'/>` + `<x xmlns='z:'><![CDATA[ … ]]></x>`，`next` 不得含 CDATA 结束标记或 XML 1.0 控制字符。生成器源码自身不走 XSLT，但它经 Vala → Perl 落进 XSLT 的 CDATA 里，所以生成器源码里也不能出现字面的 CDATA 结束标记（`media-relay.mjs` 里把它拆成 `']]' + '>'` 并自检）。
- **图片包装器**：PHP 按原版 `PHP_Piet` 思路生成 128 行、宽 `strlen(next)*3+2` 的 PNG，每列高度编码一个字节；执行者是 **`npiet`**，它读图后打印 `next`。约束：`next` 的字节只能是 LF（10）或 `0x20..0x7e`（Python 包装器满足）。
- **音频包装器**：Vala 按原版 `Vala_Velato` 思路写出 format 0 的单轨 MIDI（每个字符 72 字节事件，`MThd` + `MTrk` 长度 `strlen(next)*72+4`）；执行者是 **`Vlt.exe /s`**，它把 MIDI 编译成 `08_qr.exe`，再由 `mono 08_qr.exe` 打印 `next`。约束：`next` 为纯 ASCII + LF。
- **执行者写清楚**：PostScript 由 `gs` 执行（`-dNODISPLAY` 出 stdout、`pdfwrite` 出打印页）；Piet PNG 由 `npiet` 执行；XSLT 由 `xsltproc` 执行（SVG 只是渲染预览，不进环）；MIDI 由 `Vlt.exe` 编译执行；PDF 只是同一份 PostScript 的页面输出，不当独立语言棒。

## 文件

| 文件 | 作用 |
| --- | --- |
| `Dockerfile` | 唯一配方：`ubuntu:26.04@sha256:…` + apt 最小集合（前层缓存）+ `COPY . /work` + `env/provision.sh --no-apt` |
| `Dockerfile.dockerignore` | 构建上下文忽略：`.git`、`._*`、`/video`、`/site`、`/demo/chrono-relay/{steps,run}`、`/demo/media-relay/{steps,run}` |
| `env/packages.txt` | apt 最小集合：nodejs ruby python3 perl ghostscript xsltproc php-cli valac mono-devel gcc make unzip libpng-dev libgd-dev groff ca-certificates |
| `env/provision.sh` | 容器 / 虚拟机配餐：apt 安装（可 `--no-apt` 跳过）+ `make -C vendor` 构建 `npiet` 与 `Vlt.exe` |
| `media-relay.mjs` | Q-free 生成器：JS `f.toString()` 自打印端点 + 7 个包装器；导出 `MEDIA_RELAY_ORDER`、`STEP_FILES`、`buildMediaRelayGenerator()` |
| `hops.mjs` | 单跳执行器：各工具的真实命令、耗时统计、PNG / PDF / MIDI 结构解析 |
| `run.mjs` | P3 执行器：8 棒逐跳执行 + 逐字节比对 + 第二圈 + PDF 页校验，写 `run/report.json` |
| `probe.mjs` | P1 / P2 介质单测：只跑图片棒或音频棒并校验介质结构 |
| `doctor.mjs` | 只检查工具与 `Vlt.exe` 是否存在并打印版本；缺失只提示，不自动安装 |
| `toolchain.json` | 工具清单：`tool` / `command` / `source` / `testedVersion` / `notes` + 固定基础镜像 digest |

生成物（已被 `/demo/*/steps/`、`/demo/*/run/` 忽略）：`steps/01_gen.js`…`steps/08_qr.vala`，`run/media/04_qr.png`、`run/media/02_qr.pdf`、`run/media/08_qr.mid`、`run/media/08_qr`、`run/media/08_qr.exe`，`run/closing_01_gen.js`，`run/report.json`。

## 视频素材要求（P4，已完成）

`plans/media-relay-demo.md` 5.1 节约定：`04_qr.png` 要在成片里整图 / 放大展示（冷开场用 `npiet 04_qr.png` 打印 Python 代码）；`08_qr.mid` 除了音符渲染，**必须真的出声**（用 `video/media-relay/midi-render.mjs` 解析 MIDI 合成 WAV 混入成片，备选 `timidity` / `fluid-synth`）。本 demo 已把介质文件稳定产出在 `run/media/` 下：视频 04 的 P4 阶段直接取用 `04_qr.png` 与 `08_qr.mid`，并把 `02_qr.pdf` 栅格化成浅色横版单页放进 C3（第 02 棒）展示。
