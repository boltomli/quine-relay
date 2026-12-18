# 《在自打印里插进一种语言》260 秒 — 脚本与交付说明

对应规划：`plans/video-02-nested-dolls.md`（第三版：视频后半并入“Q 表是否必要”四方案对比）。本目录是视频 2 的实现产物；仓库既有生成物（`src/`、`Makefile`、`QR.rb`、`README.md`、`langs.png`）未改动。

## 1. 规格

| 项 | 值 |
| --- | --- |
| 场景 | `index.html`（单文件 HTML + Canvas 2D 确定性 `render(t)`），浏览器打开即可播放；`?export=1` 隐藏 UI 供逐帧导出 |
| 时长 / 帧率 | 260.000 s（7,800 帧）· 1920×1080 · 30 fps |
| 数据 | `extract-data.mjs` → `data.js`（`window.ILI`，约 14.8 KB，gitignore）；`out/insert-language.srt`（21 条字幕，gitignore） |
| 数据来源 | `measurements.json`（从本机 `demo/chrono-relay/run/report.json` 与 `demo/qfree-ring/run/report.json` 生成的受版本管理快照，2026-12-18，win32 / node v22.22.3）；`QR.rb` 字节数与行数本机读文件；`src/code-gen.rb`、`src/QR.rb.gen.rb` 源码片段带真实行号；本地存在 live report 时 `extract-data.mjs` 会深比较交叉校验（`liveChecked=true`） |
| 导出 | `node render.mjs`（headless Edge CDP 逐帧 + ffmpeg libx264，默认 `out/insert-language-16x9.mp4`，静音，无音轨）；`node render.mjs --stills 3.5,9,17` 输出 PNG 到 `out/check/` |
| 字体 | Consolas（mono）/ Microsoft YaHei（中文），系统字体，无外部依赖 |

## 2. 章节（5 章，右上章节标签 + 5 段进度条）

| 章 | 时间 | 标题 | 内容 |
| --- | --- | --- | --- |
| 序 | 0:00–0:20 | 冷开场 | 真实终端输出 `stage1Head`（C 自打印，2,263 B，sha256 `5dfe07115a02`，逐字节相同）→ 系列与主标题 → 提问“插进另一种语言还能打印回自己吗”并演示 `C → Bash → C` |
| 01 | 0:20–1:15 | 插入操作 | `demo/chrono-relay` 6 个阶段：1 种 C 自打印 → 插入 Bash / Java / JavaScript / Go（5 种闭合，Q = 3,913 B，环内合计 21,517 B，Go 打印 4,667 B C 源码，lap 2 相同）→ 对照：把 Go 插到 C 与 Bash 之间仍闭合 |
| 02 | 1:15–1:55 | 转义约束 | `class Rust < CodeGen` 模板与 `E[PREV]` 转义流程；三道 check：PostScript 括号平衡（`code-gen.rb:150`）、JVM 常量池 ≤ 65,535 B（`:664`）、Python/R/Ratfor/REXX 仅 ASCII（`:117`）；收束到“Q 是必需的吗？” |
| 03 | 1:55–3:45 | Q 表是否必需 | 3.1 纯字面嵌套不可闭环（大小严格递减矛盾）；3.2 方案 B `demo/qfree-ring`（JS `f.toString()` 自源 + 字面包装，5 语言 7,147 B = A 的 33%，Q 占 A 的 90.9%）；3.3 方案 D `QR.rb`（种子 `eval$s=%q(#$s)` 由内向外 127 层嵌套，ABBREV 12 项 / rp Re-Pair / uroboros.txt 59×211，13,664 B / 128 语言）；3.4 四方案对照表；3.5 落点“Q 是折中，不是必需” |
| 04 | 3:45–4:20 | 收尾 · 预告 | 5 语言闭环 `5/5 ✓` + 年份链；片尾预告 Chrono-Relay 年代接力（两支原型各 6 阶段）；片尾署名与诚实标注 |

## 3. 诚实边界

- **本机实测**：`demo/chrono-relay` 与 `demo/qfree-ring` 各 6 阶段（真实编译/运行/hashlib 核对）；画面标注“本机实测”。
- **数学证明**：纯字面嵌套不能闭环（每棒携带下一棒全文导致大小严格递减，绕一圈矛盾），不是实测结论。
- **源码阅读**：`QR.rb` 的 128 步按源码阅读呈现，画面右上常驻琥珀色 `源码阅读 · 本机无 Ruby，未运行 128 步`，片尾字幕再次标注；`QR.rb` 的 13,664 B / 61 行 / sha256 `01424c50ff47…`（git LF 规范内容） 是本机读文件所得。
- **片尾预告**：Chrono-Relay 只是预告原型（5 种语言），不改变正片主题“在自打印里插进一种语言”；128 种语言目前只有 `QR.rb` 的源码路线。

## 4. 常用命令

```sh
node demo/chrono-relay/run.mjs
node demo/qfree-ring/run.mjs
node video/insert-language/extract-data.mjs
node video/insert-language/render.mjs --stills 3.5,9,17,24,58,92,108,127,148,165,179,195,214,233,247,259
node video/insert-language/render.mjs          # 完整 MP4 -> out/insert-language-16x9.mp4
node site/build.mjs                            # 站点构建（含 scenes/insert-language/）
```

## 5. 字幕

`extract-data.mjs` 内 `SUBS` 为唯一时间源（`t0`/`t1`、中文主字幕、英文术语行），共 21 条，写入 `data.js` 与 `out/insert-language.srt`；画面中文主字幕 40px（超宽自动缩小或折两行 + 英文行），不重叠校验在 `extract-data.mjs` 中断言。
