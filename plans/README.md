# Quine Relay 视频与玩法规划

本目录只放**规划文档**：不包含实现代码，不修改 `QR.rb`、`Makefile`、`README.md`、`langs.png` 等任何生成物，也不动 `src/`。

- 分支：`plan/videos-and-remix`（自 `master` 切出）
- 目标：围绕 mame/quine-relay（128 种语言的 quine 接力环）规划视频与玩法
- 当前状态（2026-12-19）：视频 2 已**回归原版 `QR.rb` 主线**重做为“原版机制版”（228 秒 / 5 章 / 23 条字幕 / 6,840 帧），只打磨文本与 HTML 分镜，**本阶段不导出成片 MP4**；自造 Q 表四方案演示与 Chrono-Relay 年代叙事已从主线移除，相关文档与 demo 降级为历史归档（顶部均标注“非原版机制，不参与视频 2 主线”）。系列站点 `site/` 已同步为原版机制叙事，GitHub Actions 在发布 Release 时自动部署到 GitHub Pages（视频 01 已填 B 站嵌入与链接，视频 02 视频链接仍是预留位，见 `site/series.js`）

## 文档索引

| 文档 | 内容 | 状态 |
| --- | --- | --- |
| [video-01-uroboros.md](video-01-uroboros.md) | 视频 1：《Uroboros》30 秒概念短片 | 已出片（源码在 `video/uroboros/`） |
| [video-02-nested-dolls.md](video-02-nested-dolls.md) | 视频 2：《在自打印里插进一种语言》原版机制版规划：回到 `QR.rb` 的真实机制——`CodeGen` 子类 + `PREV` 模板、`inject` 折叠 90 段模板（91 个类覆盖 128 棒）、`check` 钩子与 `run_check`、`ABBREV` / Re-Pair / `uroboros.txt` 压缩；插入一种语言 = 写一个子类、多折叠一层、多过一道 `check`、重算压缩 | **现行方案**（HTML 分镜在 `video/insert-language/`，228 秒 / 5 章；未导出成片） |
| [../video/insert-language/script.md](../video/insert-language/script.md) | 视频 2 脚本与交付说明：规格、原版机制事实表（含源码行号）、5 章分镜、23 条字幕、诚实边界 | 已更新（原版机制版） |
| [q-table-necessity.md](q-table-necessity.md) | 历史研究：Q 表是不是必需品？共享表 Q / 无 Q 生成器 + 字面嵌套 / 纯字面嵌套 / QR.rb 四方案对比 | **历史归档 · 非原版机制**（不参与视频 2 主线） |
| [remix-playbook.md](remix-playbook.md) | 玩法 remix 手册：路径/顺序、拓扑、介质、约束游戏化 | 参考（其中 Chrono-Relay 仅为早期玩法设想，不在视频主线） |
| [chrono-relay-demo.md](chrono-relay-demo.md) | 下一支「按年代排列」小 demo 规划：候选语言与本地可用性、推荐 10/13 棒环、版本口径、更新语言候选、环境维护建议 | **规划 · 未实现**（仅语言选型与环境规划） |
| [../demo/chrono-relay/README.md](../demo/chrono-relay/README.md) | 早期原型：共享表 Q 方案，在自打印里逐次插入新语言（6 阶段实测，5 语言闭环） | **历史原型 · 非原版机制**：`node demo/chrono-relay/run.mjs` 可重跑，但不参与视频 2 主线 |
| [../demo/qfree-ring/README.md](../demo/qfree-ring/README.md) | 早期原型：去掉共享表 Q，JS 生成器（`f.toString` 自源）+ 字面包装（6 阶段实测） | **历史原型 · 非原版机制**：`node demo/qfree-ring/run.mjs` 可重跑，但不参与视频 2 主线 |
| [../video/insert-language/index.html](../video/insert-language/index.html) | 视频 2 HTML + Canvas 分镜场景（228 秒 / 5 章）：真实 `QR.rb` 文件卡、Rust / Scala 模板、`inject` 折叠与嵌套动画、`check` 钩子与 `run_check`、插入结构、六门 `check`、大小条形图、`ABBREV` 表、61×223 洞阵图与账本、129 点环与片尾；数据由 `extract-data.mjs` 从仓库文件提取并断言 | 已实现：`node video/insert-language/render.mjs --stills ...` 抽帧验证；成片未导出 |
| [../site/README.md](../site/README.md) | 视频系列介绍站点（GitHub Pages）：系列介绍、视频卡片（视频链接预留位）、原版机制与源码入口、HTML 实时预览（3 个场景）；`.github/workflows/pages.yml` 在 Release 发布时自动部署 | 已实现：`node site/build.mjs`；视频链接在 `site/series.js` 预留 |

## 推荐推进顺序

1. 文本与 HTML 阶段：继续打磨 `video/insert-language/script.md`、`plans/video-02-nested-dolls.md` 与 `video/insert-language/index.html`（时间码、字幕、画面与仓库事实一致）
2. 每次改动后运行 `node video/insert-language/extract-data.mjs` 与 `node video/insert-language/render.mjs --stills ...` 检查断言与关键帧
3. 同步站点：`node site/build.mjs`（会重跑三个场景的 `extract-data.mjs`）
4. 需要发布视频时：在 `site/series.js` 填 `videoUrl` / `embedUrl`；成片导出用 `node video/insert-language/render.mjs`（约 26 MB，不入库）
5. 历史归档（Q 表研究、两个 demo、旧版 128 层套娃 190 秒场景）是否删除或保留，另行决定

## 本机环境备注（2026-12-18 实测）

- 语言运行时：node v22.22.3、Deno 2.9.9、go 1.27.5、OpenJDK 27.0.1、dotnet SDK 9.0.321（`dotnet fsi` 跑 F# 9.0）、rustc 1.100.1、pwsh 7.7.1、Rscript 4.6.2、Git Bash 5.3、zig 0.17.1（只作 `zig cc` / `zig c++` 编译器）
- 工具：ffmpeg 9.1（full build）、chrome、make、jq、cmake
- 缺失：`python` / `python3`（WindowsApps 占位 stub）、ruby、php、perl、lua 均不可用；因此**无法在本机运行 `QR.rb` / `src/*.gen.rb` 的 128 步生成器或测试**——视频 2 所有与 `QR.rb` 相关的内容均为仓库源码阅读，并明确标注
- 视频制作：沿用“单文件 HTML + Canvas”零依赖路线，需要时再导出 MP4；成片与临时数据不入库
- 行尾提醒：仓库生成物以 git LF 规范内容为准（`QR.rb` 13,664 B）；Windows 工作区 CRLF 副本 13,725 B 只作差异注记，脚本统一归一化 LF 后断言

## 待拍板问题

1. 成片 MP4 何时导出、是否需要配乐或旁白（当前阶段只做文本与 HTML）
2. 历史归档（`demo/chrono-relay`、`demo/qfree-ring`、`plans/q-table-necessity.md`、旧版 `video/nested-dolls`）是保留标注还是删除
3. GitHub Pages 部署方式：给 `github-pages` 环境加 tag 规则重跑，或合并到 `master` 后手动触发工作流（见 `site/README.md`）
