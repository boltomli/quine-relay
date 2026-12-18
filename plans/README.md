# Quine Relay 视频与玩法规划

本目录只放**规划文档**：不包含实现代码，不修改 `QR.rb`、`Makefile`、`README.md`、`langs.png` 等任何生成物，也不动 `src/`。

- 分支：`plan/videos-and-remix`（自 `master` 切出）
- 目标：围绕 mame/quine-relay（128 种语言的 quine 接力环）规划视频与玩法
- 当前状态：视频 2 长片已于 2026-12-18 重新规划（第二版，主题仍是 128 语言环，主线换成“在自打印里插入一种语言”；同日第三版把“Q 表是否必要”的四方案对比并入视频后半）；2026-12-18 完成 260 秒 / 5 章的 HTML + Canvas 分镜场景（`video/insert-language/`），站点已接入可播；两个原型 demo 已完成并实测：共享表方案 `demo/chrono-relay`（5 种语言闭环 + 6 阶段插入）、无 Q 方案 `demo/qfree-ring`（6 阶段闭环）；系列介绍站点 `site/` 已就绪，GitHub Actions 在发布 Release 时自动部署到 GitHub Pages（视频 01 已填 B 站嵌入与链接，视频 02 视频链接预留位在 `site/series.js`）

## 文档索引

| 文档 | 内容 | 状态 |
| --- | --- | --- |
| [video-01-uroboros.md](video-01-uroboros.md) | 视频 1：《Uroboros》30 秒概念短片 | 已出片（源码在 `video/uroboros/`） |
| [video-02-nested-dolls.md](video-02-nested-dolls.md) | 视频 2：《在自打印里插进一种语言》长片规划（第二版；主题沿用《128 层套娃》128 语言环；视频后半并入“Q 表是否必要”的四方案对比） | **现行方案，已出 HTML 分镜场景**（源码在 `video/insert-language/`，260 秒 / 5 章；成片未入库） |
| [q-table-necessity.md](q-table-necessity.md) | 研究报告：Q 表是不是必需品？共享表 Q / 无 Q 生成器 + 字面嵌套 / 纯字面嵌套 / QR.rb 嵌套 + 自引用 + 压缩 四方案对比 | 已完成（对应视频 2 后半） |
| [remix-playbook.md](remix-playbook.md) | 玩法 remix 手册：路径/顺序、拓扑、介质、约束游戏化 | 参考 |
| [../demo/chrono-relay/README.md](../demo/chrono-relay/README.md) | 年代接力小 demo：片尾新方向 Chrono-Relay 的提前原型；共享表 Q 方案，在自打印里逐次插入新语言的 6 阶段实验 + 最终 5 语言闭环（C→Bash→Java→JavaScript→Go→C） | 已实现并实测：`node demo/chrono-relay/run.mjs` |
| [../demo/qfree-ring/README.md](../demo/qfree-ring/README.md) | 无 Q 原型：去掉共享表 Q，JS 生成器（`f.toString` 自源）+ 其余语言字面包装，6 阶段全部闭合（5 语言 7,147 B vs 共享表 21,517 B） | 已实现并实测：`node demo/qfree-ring/run.mjs` |
| [../video/insert-language/index.html](../video/insert-language/index.html) | 视频 2 HTML + Canvas 分镜场景（260 秒 / 5 章）：冷开场、插入操作（6 阶段实测）、转义约束、Q 表四方案对比、收尾与 Chrono-Relay 预告；数据由 `extract-data.mjs` 从 `measurements.json` + 仓库源码生成 | 已实现：`node video/insert-language/render.mjs --stills`；`node video/insert-language/render.mjs` 导出 MP4 |
| [../site/README.md](../site/README.md) | 视频系列介绍站点（GitHub Pages）：系列介绍、视频卡片（视频链接预留位）、片尾预告与原型、HTML 实时预览（3 个场景）；`.github/workflows/pages.yml` 在 Release 发布时自动部署 | 已实现：`node site/build.mjs`；视频链接在 `site/series.js` 预留 |

## 推荐推进顺序

1. 确认视频 2 第二版的方向、时长（4:00–4:30、4 段）与旁白形式（见下方待拍板）
2. demo 已就绪：`node demo/chrono-relay/run.mjs`；6 阶段逐跳结果在 `demo/chrono-relay/run/report.json`（生成物被 gitignore）
3. 若确认制作：先定稿逐句脚本（demo 数字读 `report.json`，QR.rb 片段标文件与行号），再做真实终端捕获/回放分镜，最后合成导出
4. 发布视频时：在 `site/series.js` 填 `videoUrl` / `embedUrl`，合并主分支后发布 Release 自动部署到 GitHub Pages（首次需在仓库 Settings → Pages 把 Source 设为 GitHub Actions）
5. 扩展方向（可选）：demo 并入更多本机可用语言；无 Q 原型 `demo/qfree-ring` 向压缩式闭环扩展（向 QR.rb 路线靠，验证能否上 128 种）

## 本机环境备注（2026-12-18 实测）

- 语言运行时：node v22.22.3、Deno 2.9.9、go 1.27.5、OpenJDK 27.0.1、dotnet SDK 9.0.321（`dotnet fsi` 跑 F# 9.0）、rustc 1.100.1、pwsh 7.7.1、Rscript 4.6.2、Git Bash 5.3、zig 0.17.1（只作 `zig cc` / `zig c++` 编译器；zig 0.17 自身的 stdout API 与旧写法不兼容，未作为 Zig 语言使用）
- 工具：ffmpeg 9.1（full build）、chrome、make、jq、cmake
- 缺失：`python` / `python3`（WindowsApps 占位 stub，退出码 9009）、ruby、php、perl、lua 均不可用；因此**无法运行 `QR.rb` / `src/*.gen.rb` 的 128 步生成器或测试**（涉及 QR.rb 的影片内容按源码阅读处理并明确标注）
- 视频制作：沿用“单文件 HTML + Canvas”零依赖路线再导出 MP4（`video/*/` 已有两套可复用场景源码）；成片与临时数据不入库
- Windows 行尾提醒：MSVCRT/UCRT 文本模式会把 `\n` 写成 `\r\n`；demo 里 C 用 `_setmode(_fileno(stdout), _O_BINARY)` 保证 stdout 二进制输出

## 待拍板问题

1. 视频 2 第二版是否按 `video-02-nested-dolls.md` 推进？目标时长 4:00–4:30、可切 4 段是否合适？
2. 旁白形式：真人录音 / TTS / 纯字幕 + 配乐？
3. 旧的《128 层套娃》成片（`video/nested-dolls/` 源码，190 s 版）保留为历史，还是之后清理？
4. demo 是否继续扩展：并入更多本机可用语言，或把无 Q 原型 `demo/qfree-ring` 做成压缩式闭环对照？
