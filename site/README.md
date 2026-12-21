# 系列站点（GitHub Pages）

这个目录是视频系列的介绍站：系列介绍、视频卡片（视频 01 / 02 / 03 已填 B 站嵌入与外链，视频 02+ 仍为预留位）、原版机制与源码入口、四个可直接在浏览器播放的 HTML 分镜，以及资料链接。

## 目录

| 文件 | 作用 |
| --- | --- |
| `index.html` | 首页骨架（由 `app.js` 用 `series.js` 的数据渲染） |
| `series.js` | **要改的就是这个文件**：文案、视频列表、**视频链接（`videoUrl` / `embedUrl`）**、资源列表 |
| `style.css` | 深色终端风格样式（与视频视觉一致），响应式 |
| `app.js` | 渲染首页、视频链接槽位（预留位 / 播放入口 / 点击后才加载的嵌入播放器） |
| `build.mjs` | 构建脚本：运行 `video/*/extract-data.mjs` 生成 `data.js`，复制站点、仓库图片与全部 HTML 分镜（4 个）到 `site/dist/`，写 `build-info.js` 与 `.nojekyll` |
| `dist/` | 构建产物（已 gitignore，不入库） |

## 填视频链接（预留位）

打开 `site/series.js`，找到对应 `episodes` 条目：

```js
videoUrl: "",   // ← 发布后填观看链接，例如 https://www.bilibili.com/video/BVxxxx
embedUrl: "",   // ← 可选：可嵌入播放器地址；填了它就直接在卡片里嵌入播放器
```

- 两个都为空：卡片显示虚线占位框「视频链接预留位 · 待发布」。
- 只填 `videoUrl`：占位框变成「▶ 观看视频」入口（新窗口打开）。
- 填 `embedUrl`：卡片内显示点击播放封面，点击后才创建 16:9 嵌入播放器（`app.js` 在点击时追加 `autoplay=1`，打开页面不自动播放；此时 `videoUrl` 可留空）。

改完 `series.js` 提交即可；下一次部署会自动带上。也可以先构建预览：`node site/build.mjs`，然后直接打开 `site/dist/index.html`（或起任意静态服务器）。

## 部署（GitHub Actions → GitHub Pages）

工作流：`.github/workflows/pages.yml`（官方 Pages actions：`configure-pages` / `upload-pages-artifact` / `deploy-pages`）。

- **自动**：推送 `site-v*` 标签（最新 `site-v4`）时，部署该 tag 指向的提交；发布 GitHub Release（`release: published`）时也会触发。
- **手动**：Actions → **Pages** → Run workflow（`workflow_dispatch`）。
- 权限：`contents: read`、`pages: write`、`id-token: write`；`concurrency: pages` 不取消进行中的部署。
- 站点地址：`https://<owner>.github.io/<repo>/`（项目站点；页面内全部使用相对路径，无需改 base）。
- 构建步骤：Node 22 → `node site/build.mjs` → 上传 `site/dist`。

### 首次启用（只需一次）

仓库 Settings → **Pages** → Build and deployment → Source 选择 **GitHub Actions**。
（如果 Pages 未启用，`deploy-pages` 会失败并提示 Get Pages site failed。）

### 触发顺序注意

`release` 事件检出的是该 release 的 tag，所以站点内容（`site/`、`.github/workflows/pages.yml`）要先合并进 tag 指向的分支，再打 tag / 发布 Release。手动 `workflow_dispatch` 则直接构建所选分支。

注意：仓库的 `github-pages` 环境保护规则目前只允许 `master` 分支部署；由 `site-v1` 这类 tag 触发的部署会被拒（构建成功、deploy 失败）。可在 Settings → Environments → `github-pages` 增加允许的 tag 规则后重跑，或把分支合并进 `master` 后手动触发工作流。

## 页面内容来源

- 视频 1 Uroboros（30 秒）、视频 2《128 层套娃》（126 秒 · 技术解说）、视频 02+ 长片分镜《在自打印里插进一种语言》（228 秒 · 视频 02 原版机制版 · 视频 03 前导）与视频 3 分镜《Chrono-Relay》（130 秒 · 年代重排 MVP）的 HTML 分镜：从 `video/uroboros/index.html`、`video/nested-dolls/index.html`、`video/insert-language/index.html`、`video/chrono-relay/index.html` 复制，并在构建时运行各自的 `extract-data.mjs` 重新生成 `data.js`（断言失败构建即失败）。
- 视频 2《128 层套娃》已发布到 B 站（`https://www.bilibili.com/video/BV1eQUHzoEzn/`）：卡片里同时填了 `embedUrl`（B 站播放器 iframe，点击封面后才加载，`autoplay=0` 不自动播放）与 `videoUrl`（外链），播放器下方附“在 B 站打开”；卡片场景指向 `scenes/nested-dolls/index.html`。
- 视频 02+ 长片《在自打印里插进一种语言》（视频 02 原版机制版）仍是后续分镜（`episodes[2]` / `scenes/insert-language/index.html`），同时作为**视频 03《Chrono-Relay》具体实现的前导**（站点与视频 03 均标注）；视频链接与 embed 保留预留位，成片尚未导出。
- 视频 3《Chrono-Relay》是「年代重排」的**玩法 MVP** 分镜（`episodes[3]` / `scenes/chrono-relay/index.html`）：**基准代码库为 `boltomli/quine-relay` 的 `plan/videos-and-remix` 分支**（上游 `mame/quine-relay`）；`demo/chrono-relay/` 的 12 语言年代闭环（C/AWK/C++/Perl/Bash/Python/JavaScript/Ruby/Go/Rust/TypeScript/Zig，本阶段不含 Swift），**唯一实现为不带共享表 Q 的 Q-free 环**（JS `f.toString()` 自打印生成器 3,243 B + 11 层字面包装，源码合计 59,131 B）；A 共享表 Q / C 纯字面嵌套 / D 原版 QR.rb / E 自读文件只在文档与分镜的「方案对比」章节对比表出现，demo 不再实现 Q 版；C/C++ 分别用 `gcc`/`g++`；实测 12 跳逐字节相等 + 第二圈一致；**7 章 130 秒**：先以视频 02+《插入一种语言》为前导（17–40 s），再用 A–E 方案对比表（40–61 s）进入 Q-free 机制与实测；成片含 130 秒程序化配乐（AAC 48 kHz 立体声），结尾预告含 PNG、PostScript、MIDI 与 XSLT/SVG；已发布到 B 站（`https://www.bilibili.com/video/BV1uyUpzHEGu/`）：卡片同时填了 `embedUrl`（B 站播放器 `https://player.bilibili.com/player.html?bvid=BV1uyUpzHEGu&page=1`，点击封面后才加载，打开页面不自动播放）与 `videoUrl`（外链），播放器下方附“在 B 站打开”；`scenes` 里的 Chrono-Relay 状态同步改为「分镜可播 · 已发布 B 站」。
- 叙事以仓库原版 `QR.rb` 的真实机制为主线（CodeGen 子类 + PREV 模板、inject 折叠 90 段模板、check 钩子与 run_check、ABBREV / Re-Pair / uroboros.txt 挖洞）；早期自造 Q 表四方案演示与旧 5 语言原型已清理（结论保留在 `plans/q-table-necessity.md`），不进站点主叙事；`demo/chrono-relay` 仅以独立玩法分镜出现，不冒充原版机制。
- 视频 1《Uroboros》已发布到 B 站（`https://www.bilibili.com/video/BV1wVmZziEqT/`）：卡片里同时填了 `embedUrl`（B 站播放器 iframe，点击封面后才加载，`autoplay=0` 不自动播放）与 `videoUrl`（外链），播放器下方附“在 B 站打开”。
- 页面里的仓库链接通过 `build-info.js` 里的 `ref`/`sha` 指向部署时的 tag 或分支。
