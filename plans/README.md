# Quine Relay 视频与玩法规划

本目录只放**规划文档**：不包含实现代码，不修改 `QR.rb`、`Makefile`、`README.md`、`langs.png` 等任何生成物，也不动 `src/`。

- 分支：`plan/videos-and-remix`（自 `master` 切出）
- 目标：围绕 mame/quine-relay（128 种语言的 quine 接力环）规划两支视频和一组"类似玩法"的 remix 方向
- 当前状态：规划完成，等待确认方向后再进入实现

## 文档索引

| 文档 | 内容 | 对应产出物（后续） |
| --- | --- | --- |
| [video-01-uroboros.md](video-01-uroboros.md) | 视频 1：《Uroboros》30 秒概念短片 | 横版 + 竖版 MP4/GIF |
| [video-02-nested-dolls.md](video-02-nested-dolls.md) | 视频 2：《128 层套娃》3–4 分钟技术解说 | 完整脚本、分镜、章节化 MP4 |
| [remix-playbook.md](remix-playbook.md) | 玩法 remix 手册：路径/顺序、拓扑、介质、约束游戏化 + 重排可行性与验证方法 | 概念优先级矩阵、后续原型 |

## 推荐推进顺序

1. 确认方向与参数（见下方待拍板问题）
2. 公共数据提取：只读解析 `README.md` 语言表、`Makefile` 步骤标题、`src/code-gen.rb` 片段，生成视频与图示共用的数据清单
3. 制作视频 1（概念短片，先出动态分镜/预览再导出）
4. 制作视频 2（解说，先定稿逐句脚本并核对 repo 事实，再做动画与字幕/旁白）
5. 选一个 remix 原型动手（建议从 Chrono-Relay 图示版 / Relay Lite 短环 / 解谜小游戏里选）

## 本机环境备注（已确认）

- 可用：`node v26`、`Python 3.12`、`ffmpeg 9.1`（含 drawtext/xfade/zoompan）、`chrome`、`dotnet`、`cargo`、`docker`/`wsl` 客户端
- 字体：`msyh.ttc`、`consola.ttf`、`arial.ttf`
- 缺失：`ruby`、PIL/numpy/manim、全局 npm 动画包
- 因此：视频可用"单文件 HTML + Canvas"零依赖制作再导出 MP4；但**当前环境无法运行 `make` / `src/test.rb` / 任何生成器**，涉及真实 128 步运行或重排验证的部分需要 Docker（需构建镜像，体积与耗时未测）或 WSL/Ubuntu 环境

## 待拍板问题

1. 视频画幅与语言：主版 16:9 还是竖屏 9:16 优先？字幕只中文还是中英双语？
2. 视频 2 旁白：真人录音 / TTS / 纯字幕 + 配乐（先按"脚本先行、字幕可独立成立"规划）
3. 是否需要"真实跑 128 步"的录屏素材（需要先验证 Docker/WSL 可行性）
4. Remix 先做哪个原型：Chrono-Relay（年代重排）/ Relay Lite 短环 / 解谜游戏 / 其他
5. 本目录文档是否提交到 `plan/videos-and-remix` 分支、是否推送
