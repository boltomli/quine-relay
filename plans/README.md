# Quine Relay 视频与玩法规划

本目录只放**规划文档**：不包含实现代码，不修改 `QR.rb`、`Makefile`、`README.md`、`langs.png` 等任何生成物，也不动 `src/`。

- 分支：`plan/videos-and-remix`（自 `master` 切出）
- 目标：围绕 mame/quine-relay（128 种语言的 quine 接力环）规划视频与玩法；自视频 03《Chrono-Relay》起，基于 `boltomli/quine-relay` 的 `plan/videos-and-remix` 分支实现与出片（上游仍为 mame/quine-relay）
- 当前状态（2026-12-19）：视频 2 已**回归原版 `QR.rb` 主线**重做为“原版机制版”（228 秒 / 5 章 / 23 条字幕 / 6,840 帧），只打磨文本与 HTML 分镜，**本阶段不导出成片 MP4**；自造 Q 表四方案演示与 Chrono-Relay 年代叙事已从主线移除，相关文档与 demo 降级为历史归档（顶部均标注“非原版机制，不参与视频 2 主线”）。系列站点 `site/` 已同步为原版机制叙事，GitHub Actions 在发布 Release 时自动部署到 GitHub Pages（视频 01 已填 B 站嵌入与链接，视频 02 视频链接仍是预留位，见 `site/series.js`）
- 当前状态（2026-12-21）：视频 5《九重自画像 · Self-Print》压缩为 96 秒版（96 秒 / 6 章 / 29 条字幕 / 2,880 帧），新增程序化配乐 `video/selfprint/music.mjs` 并导出带 AAC 音轨的成片（`out/selfprint-16x9.mp4`：2,880 帧 / 23,699,481 B / SHA-256 `dfdb7293fb42…`，AAC 192 kbps 48 kHz 立体声，-24.5 LUFS，**未发布**；成片与 WAV 不入库）。实验镜像、探针与 `selfprint` CLI 在 `experiments/toolchain-variants/`，已提交并推送到 `origin/plan/videos-and-remix`（commit `39f5d9c`）；视频 05 的 `video/selfprint/` 与 `plans/video-05-selfprint.md` 已提交并推送到同一分支
- 当前状态（2026-12-21 · 站点）：视频 03《Chrono-Relay》已发布到 B 站（`https://www.bilibili.com/video/BV1uyUpzHEGu/`），`site/series.js` 填入 `videoUrl` 与 `embedUrl`、状态改为「已发布 · B 站」，站点推送并打标签 `site-v4`
- 当前状态（2026-12-22 · 站点）：视频 02+《在自打印里插进一种语言》移除独立条目（仅作视频 03 前导文字）；新增视频 04《换介质接力 · Media Relay》卡片（成片已重新导出、未发布，分镜暂未上站）与视频 05《九重自画像 · Self-Print》卡片 + 分镜预览（未发布占位）；站点改动已推送（分支，未打标签）
- 当前状态（2026-12-23 · 站点）：视频 04《换介质接力 · Media Relay》发布到 B 站（`https://www.bilibili.com/video/BV1LuUyzREBM/`），`site/series.js` 填入 `videoUrl` 与 `embedUrl`（`https://player.bilibili.com/player.html?bvid=BV1LuUyzREBM&page=1`）、状态改为「已发布 · B 站」，并统一全站文案（tagline / stats / about / thread / episodes / scenes / resources 与 `site/index.html` 静态说明）；站点改动已推送并打标签 `site-v5`（指向 commit `5bdf5d1`）
- 当前状态（2026-12-23 · 站点，分镜上站）：视频 04《换介质接力 · Media Relay》分镜上站（`SCENES` 增 `media-relay`，卡片场景改为「浏览器内实时预览（134 秒 · 7 章）」，`scenes` 列表 5 个、状态「分镜可播 · 已发布 B 站」）；PNG 183,348 B / PDF 9,857 B / MIDI 569,186 B / PDF 页图 113,727 B / MIDI JSON 5,126 B 入库 `video/media-relay/fixtures/`，sha256 记在 `run-snapshot.json`，`extract-data.mjs` 不再依赖 `demo/media-relay/run/` 与 `gs`；站点改动已推送并打标签 `site-v6`（指向 commit `3eb45c6`）

## 文档索引

| 文档 | 内容 | 状态 |
| --- | --- | --- |
| [video-01-uroboros.md](video-01-uroboros.md) | 视频 1：《Uroboros》30 秒概念短片 | 已出片（源码在 `video/uroboros/`） |
| [video-02-nested-dolls.md](video-02-nested-dolls.md) | 视频 2：《在自打印里插进一种语言》原版机制版规划：回到 `QR.rb` 的真实机制——`CodeGen` 子类 + `PREV` 模板、`inject` 折叠 90 段模板（91 个类覆盖 128 棒）、`check` 钩子与 `run_check`、`ABBREV` / Re-Pair / `uroboros.txt` 压缩；插入一种语言 = 写一个子类、多折叠一层、多过一道 `check`、重算压缩 | **现行方案**（HTML 分镜在 `video/insert-language/`，228 秒 / 5 章；未导出成片） |
| [../video/insert-language/script.md](../video/insert-language/script.md) | 视频 2 脚本与交付说明：规格、原版机制事实表（含源码行号）、5 章分镜、23 条字幕、诚实边界 | 已更新（原版机制版） |
| [q-table-necessity.md](q-table-necessity.md) | 历史研究：Q 表是不是必需品？共享表 Q / 无 Q 生成器 + 字面嵌套 / 纯字面嵌套 / QR.rb 四方案对比（现行文档与分镜为 A–E 五方案对比表，只有 B 进入实现） | **历史归档 · 非原版机制**（不参与视频 2 主线） |
| [remix-playbook.md](remix-playbook.md) | 玩法 remix 手册：路径/顺序、拓扑、介质、约束游戏化 | 参考（其中 Chrono-Relay 仅为早期玩法设想，不在视频主线） |
| [chrono-relay-demo.md](chrono-relay-demo.md) | 「按年代排列」小 demo 规划与实现记录：候选语言、12 棒 Q-free 唯一实现（JS 自打印生成器 + 11 层字面包装，无共享表；A/C/D/E 仅在对比表与历史记录；不含 Swift，含 C++ / JS / TS）、版本口径、更新语言候选、工具版本说明 | **已实现 MVP**（唯一实现 Q-free、方案对比表进文档与分镜、视频 7 章含配乐、已发布 B 站 BV1uyUpzHEGu、站点已同步） |
| [media-relay-demo.md](media-relay-demo.md) | 视频 04《换介质接力 · Media Relay》新 demo 设计：**不做实时音频合成**（ChucK / SuperCollider / Csound / Strudel / Sonic Pi / Glicol / Faust 不进本期）；四类已有介质全部保留（PostScript :141、PHP_Piet :166、XSLT :1458、Vala_Velato :1571；Makefile :427 作可选扩展）；独立 `demo/media-relay/` Q-free 环，**花插 8 棒**：JS 文本 → PostScript 文档 → Ruby → Piet PNG 图片 → Python → XSLT 文档 → Perl → MIDI/Velato 音频 → 回到 JS；视频切入用 Piet PNG 冷开场；新增**开发环境控制方案**（定案：**Dockerfile 唯一配方 + Colima 0.10.3（Lima 底座）+ Docker CLI 29.10.2** 供 macOS 本地、**Docker Desktop（WSL2 Linux 容器）** 供 Windows 复用同一 Dockerfile、Linux CI 同一 build/run；已比较并用事实记录 Lima 2.3.1 / Colima 0.10.3 / Podman 6.2.1+krunkit / Nix（mono aarch64-darwin 历史 broken）/ UTM 5.0.9 兜底；L0 doctor / L1 `vendor/local` 隔离前缀 / 版本清单 `toolchain.json` / 产物与清理边界；Windows 需 LF 行尾 + `Dockerfile.dockerignore`；**环境已实测**：Colima 0.10.3 + Docker 29.10.2 + Ubuntu 26.04 arm64 容器跑通 Chrono 12 棒（12/12 + lap2 OK），记录 Node 26.15.1 / Zig 0.15.2 等踩坑，并确认 `php-cli`/`valac`/`mono-devel` 在 arm64 源中存在）；视频硬要求：图片整图与放大展示、MIDI 除音符渲染外必须真的出声（`midi-render.mjs` 解析 `08_qr.mid` → WAV 混入成片，备选 timidity / fluid-synth；修订版改为开头 8 字符的慢放重排）；**P1–P4 已实测通过**（2026-12-20 容器内：`probe.mjs p1` PNG 27728×128 → npiet 输出 9,242 B 逐字节一致；`probe.mjs p2` MIDI 569,186 B → Vlt.exe 输出 7,905 B 逐字节一致；`run.mjs` 8/8 跳 + 第二圈 OK，源码合计 80,908 B，`02_qr.pdf` 单页 792×612 横版 9,857 B；Dockerfile 构建需 BuildKit、packages 增 libpng-dev / libgd-dev / groff、vendor 目标传绝对路径；P4 视频 04 已导出（修订版三）：134 s / 7 章 / 28 字幕，C3 第 02 棒展示 `02_qr.pdf` 浅色横版单页（gs 真打出来的页图，停留 55.0–61.7 s），Piet PNG 整图 + 放大，MIDI 开头 8 字符慢放重排 92.0–98.5 s 真实出声，结尾不预告后续（先停在这里），成片 4,020 帧 + AAC 48 kHz / -24.1 LUFS，21,972,812 B，SHA-256 `c58f3ac5…`，已发布到 B 站（BV1LuUyzREBM）；2026-12-22 用 wslc 重跑 8 棒后重新导出）；**镜像不再 COPY 整 repo**（工具链在 `/opt/media-relay`，demo 源烘焙进 `/work/demo/media-relay`），支持 `docker/wslc run -v <repo>:/work` 挂载热运行（`hops.mjs` 回退镜像工具链；默认、挂整 repo、只挂 demo 三种方式均实测通过）；**Windows 无 Docker Desktop**：`wslc 3.1.0.0`（CLI 兼容 docker）已用同一 Dockerfile 在 linux/amd64 容器复测 P1–P3 通过（2026-12-20；镜像源走 `--build-arg BASE_IMAGE=…` 同 digest，CRLF 由 `demo/media-relay/.gitattributes` 与 Dockerfile 归一化兜底；见 media-relay-demo.md 6.10 与 demo/media-relay/README.md）；MEI / 实时合成仅保留备查，不进主环；原型顺序 P0–P4 | **P1–P4 已完成（视频 04 2026-12-22 重新导出并通过校验，21,972,812 B / SHA-256 `c58f3ac5…`，已发布到 B 站 BV1LuUyzREBM；已上站卡片并填 embed 与外链，分镜已上站 `scenes/media-relay/index.html`，载体与派生数据入库 `video/media-relay/fixtures/`）** |
| [../demo/chrono-relay/README.md](../demo/chrono-relay/README.md) | 年代环（**唯一实现 Q-free，无共享表 Q**；A 共享表 Q / C 纯字面嵌套 / D 原版 QR.rb / E 自读文件仅在对比表出现）：C→AWK→C++→Perl 5→Bash→Python 3→JavaScript→Ruby→Go→Rust→TypeScript→Zig，C/C++ 用 `gcc`/`g++`；Q-free 12 棒环 12/12 闭合 + 第二圈一致 | **现行玩法 MVP**：`node demo/chrono-relay/run-qfree.mjs` |
| [../video/chrono-relay/script.md](../video/chrono-relay/script.md) | 视频 03 HTML + Canvas 分镜脚本（130 秒 / 7 章 / 26 条字幕）：标题环、1972–2016 年代轴、前导分镜《在自打印里插进一种语言》、A–E 方案对比表、Q-free 机制（JS 自打印生成器 + 11 层包装）、Q-free 12 跳实测表、含 MIDI 的多媒体接力预告 | 已实现并导出带配乐 MP4，已发布到 B 站（`https://www.bilibili.com/video/BV1uyUpzHEGu/`）：`video/chrono-relay/out/chrono-relay-16x9.mp4` |
| [../video/media-relay/script.md](../video/media-relay/script.md) | 视频 04 HTML + Canvas 分镜脚本（134 秒 / 7 章 / 28 条字幕）：Piet PNG 冷开场（整图 + 480 px 放大）、原版介质盘点、8 棒花插环、前四棒实测（同一份 02_qr.ps 的 stdout 打印 + gs -sDEVICE=pdfwrite 浅色横版单页展示 / Piet PNG 整图放大 + 逐列字节映射）、后四棒实测（Vala MIDI + 开头 8 字符慢放重排 92.0–98.5 s 真实播放）、闭环与第二圈、收尾（先停在这里，不预告后续） | 已实现并导出带配乐 MP4，已发布到 B 站（`https://www.bilibili.com/video/BV1LuUyzREBM/`）：`video/media-relay/out/media-relay-16x9.mp4` |
| [../video/insert-language/index.html](../video/insert-language/index.html) | 视频 2 HTML + Canvas 分镜场景（228 秒 / 5 章）：真实 `QR.rb` 文件卡、Rust / Scala 模板、`inject` 折叠与嵌套动画、`check` 钩子与 `run_check`、插入结构、六门 `check`、大小条形图、`ABBREV` 表、61×223 洞阵图与账本、129 点环与片尾；数据由 `extract-data.mjs` 从仓库文件提取并断言 | 已实现：`node video/insert-language/render.mjs --stills ...` 抽帧验证；成片未导出 |
| [video-05-selfprint.md](video-05-selfprint.md) | 视频 5《九重自画像 · Self-Print》规划：同一份 `selfprint.ts` 交给 11 条工具链的自画像差异（10 成功 / 1 报错 / 9 组）、三条反作弊规则、`selfprint` CLI（portrait / check / quine / list）、真 quine 边界（`quine.js` 8/11 PASS / 3 FAIL 及失败原因）、96 秒 6 章时间表、证据与数据来源、明确不做什么、验收标准 | **现行方案**（HTML 分镜在 `video/selfprint/`，96 秒 / 6 章 / 29 条字幕；已配乐并导出带 AAC 音轨成片，未发布；已上站：卡片 + 分镜预览，未发布占位） |
| [../video/selfprint/script.md](../video/selfprint/script.md) | 视频 5 脚本与交付说明：规格、事实表（探针、11 管线、strip 7 组、quine 8 PASS / 3 FAIL 及失败输出）、6 章分镜、29 条字幕表、诚实边界、常用命令 | 已实现（HTML 分镜 + 抽帧验证 + 配乐与成片导出） |
| [../video/selfprint/index.html](../video/selfprint/index.html) | 视频 5 HTML + Canvas 分镜场景（96 秒 / 6 章）：九宫格冷开场、三条规则与源码、11 管线逐条点名、tsx / tsc / Node 指纹解读、自画像 ≠ quine 边界、`selfprint` CLI 与退出码；数据由 `extract-data.mjs` 生成并断言 | 已实现：抽帧验证；配乐与成片 `out/selfprint-16x9.mp4` 已导出（未发布） |
| [../site/README.md](../site/README.md) | 视频系列介绍站点（GitHub Pages）：系列介绍、视频卡片（01–04 已填 B 站链接与嵌入，05 预留位）、原版机制与源码入口、HTML 实时预览（5 个场景：Uroboros、128 层套娃、Chrono-Relay、换介质接力、九重自画像）；`.github/workflows/pages.yml` 在 Release 发布时自动部署 | 已实现：`node site/build.mjs`；视频链接在 `site/series.js` 维护 |

## 推荐推进顺序

1. 文本与 HTML 阶段：继续打磨 `video/insert-language/script.md`、`plans/video-02-nested-dolls.md` 与 `video/insert-language/index.html`（时间码、字幕、画面与仓库事实一致）
2. 每次改动后运行 `node video/insert-language/extract-data.mjs` 与 `node video/insert-language/render.mjs --stills ...` 检查断言与关键帧
3. 同步站点：`node site/build.mjs`（会重跑五个场景的 `extract-data.mjs`）
4. 需要发布视频时：在 `site/series.js` 填 `videoUrl` / `embedUrl`；成片导出用 `node video/insert-language/render.mjs`（约 26 MB，不入库）
5. 视频 05 维护：改动后运行 `node video/selfprint/extract-data.mjs` 与 `node video/selfprint/render.mjs --stills ...` 检查断言与关键帧；需要成片时先运行 `node video/selfprint/music.mjs` 生成 `out/selfprint-bgm.wav`，再运行 `node video/selfprint/render.mjs --music video/selfprint/out/selfprint-bgm.wav`（默认输出 `out/selfprint-16x9.mp4`，96 s 带 AAC 192k 音轨；不加 `--music` 则静音；均不入库）；视频 05 已上站（卡片 + 分镜预览）；发布后在 `site/series.js` 的 selfprint 条目填 `videoUrl` / `embedUrl` 并改状态
6. 历史归档（Q 表研究、旧版 128 层套娃 190 秒场景）是否删除或保留，另行决定（两个旧 demo 目录已清理）

## 环境备注（2026-12-18 历史记录）

- 语言运行时：node v22.22.3、Deno 2.9.9、go 1.27.5、OpenJDK 27.0.1、dotnet SDK 9.0.321（`dotnet fsi` 跑 F# 9.0）、rustc 1.100.1、pwsh 7.7.1、Rscript 4.6.2、Git Bash 5.3、zig 0.17.1（只作 `zig cc` / `zig c++` 编译器）
- 工具：ffmpeg 9.1（full build）、chrome、make、jq、cmake
- 缺失：`python` / `python3`（WindowsApps 占位 stub）、ruby、php、perl、lua 均不可用；因此当时**无法运行 `QR.rb` / `src/*.gen.rb` 的 128 步生成器或测试**——视频 2 所有与 `QR.rb` 相关的内容均为仓库源码阅读，并明确标注
- 视频制作：沿用“单文件 HTML + Canvas”零依赖路线，需要时再导出 MP4；成片与临时数据不入库
- 行尾提醒：仓库生成物以 git LF 规范内容为准（`QR.rb` 13,664 B）；Windows 工作区 CRLF 副本 13,725 B 只作差异注记，脚本统一归一化 LF 后断言
- 2026-12-21 补充：Windows 本机可用 `wslc`（Docker CLI 兼容）运行 `experiments/toolchain-variants/` 构建的 `toolchain-variants:local` 镜像（linux/amd64），镜像内含 Bun / Deno / Node / tsc / esbuild / swc / tsx / Babel / 两条 minify 共 11 条管线；`selfprint` CLI 与 `quine.js` 夹具实测均在容器内完成

## 待拍板问题

1. 其余视频的成片 MP4 何时导出、是否需要配乐或旁白（视频 05 已加配乐并导出，未发布）
2. 历史归档（`plans/q-table-necessity.md`、旧版 `video/nested-dolls` 190 秒场景）是保留标注还是删除（旧 `demo/chrono-relay` 与 `demo/qfree-ring` 目录已清理；qfree-ring 的结论保留在 `plans/q-table-necessity.md`）
3. GitHub Pages 部署方式：给 `github-pages` 环境加 tag 规则重跑，或合并到 `master` 后手动触发工作流（见 `site/README.md`）
4. 视频 05 的 B 站发布链接仍待拍板
