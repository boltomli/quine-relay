// Quine Relay 视频系列 — 站点数据
//
// 更新文案或填入视频链接只需要改这个文件，页面（index.html / app.js）不用动。
// 视频链接槽位：每个 episode 可填 videoUrl（跳转链接）和 embedUrl（可嵌入播放器地址）。
// 填了 embedUrl 会先显示“点击播放”封面，点击后才嵌入播放器（打开页面不会自动播放）；
// 若同时填了 videoUrl，播放器下方会附“在 B 站打开”的链接；
// 两者都为空时显示“视频链接预留位”。
window.QR_SERIES = {
  site: {
    title: "Quine Relay 视频系列",
    kicker: "QUINE RELAY · 128 LANGUAGES · ONE LOOP",
    tagline: "128 种语言，一个环。然后，在自打印里插进一种语言。",
    repo: "https://github.com/boltomli/quine-relay",
    upstream: "https://github.com/mame/quine-relay",
    heroImage: "assets/langs.png",
    heroCaption: "langs.png · 128 种语言首尾相接（仓库原图）",
    stats: [
      { value: "128", label: "种语言首尾相接" },
      { value: "13,664 B", label: "QR.rb · 整条接力环" },
      { value: "30 s", label: "视频 01 · 概念短片" },
      { value: "2:06", label: "视频 02 · 套娃解说" }
    ]
  },

  about: {
    kicker: "ABOUT",
    title: "一个环，一条主线",
    lead: "一个 Ruby 程序，生成一个 Rust 程序，生成一个 Scala 程序……经过 128 种语言，最后打印回最初那份 Ruby 自己。",
    paragraphs: [
      "这个系列围绕 mame/quine-relay 的 128 语言 quine 接力环：先用 30 秒把“环”记住，再用 2 分 06 秒的技术解说《128 层套娃》拆开原版 QR.rb 的壳、折叠与压缩，然后把原版机制落到一个操作——在自打印的中间插入一种语言。",
      "原版里没有语言清单式的排布：91 个 CodeGen 子类给出 90 段带 PREV 洞的模板，inject 从自引用种子 \"eval$s=%q(#$s)\" 由内向外折叠，覆盖 128 棒；每个 PREV 洞先包一层 check[...] 钩子，写文件前剥掉，再由 run_check 重放整条链。",
      "嵌套把中间程序撑到 4.69 MB，三道压缩压回 13,664 字节：ABBREV 把 12 个高频片段换成单字符、rp 做 Re-Pair、再按 uroboros.txt 的 # 洞把代码切碎（9,888 + 3,715 + 61 = 13,664）。插入一种语言，就是再写一个 CodeGen 子类、多折叠一层、多过一道 check，再重算压缩，128 棒变 129 棒仍闭合。",
      "视频 02《128 层套娃》与后续《在自打印里插进一种语言》的分镜都是仓库源码阅读，数字、模板、check 片段都读自 QR.rb、src/code-gen.rb、src/QR.rb.gen.rb、src/uroboros.txt、Makefile 与真实生成物大小快照，并带文件路径与行号。"
    ],
    thread: [
      { label: "概念", title: "Uroboros", text: "30 秒短片：128 种语言，一个环；静音也看得懂。" },
      { label: "技术解说", title: "128 层套娃", text: "视频 02：2 分 06 秒拆开 QR.rb 的壳、折叠、ABBREV 与 uroboros.txt 挖洞。" },
      { label: "机制", title: "环是套出来的", text: "inject 从自引用种子由内向外套 90 段模板；91 个类覆盖 128 棒。" },
      { label: "压缩", title: "塞进 13.7 KB", text: "ABBREV、Re-Pair、uroboros.txt 挖洞：9,888 + 3,715 + 61 = 13,664 B。" }
    ]
  },

  episodes: [
    {
      no: "01",
      id: "uroboros",
      kind: "概念短片",
      title: "Uroboros",
      subtitle: "128 种语言，一个环",
      duration: "30 秒 · 1920×1080 / 30fps",
      status: { label: "已发布 · B 站", tone: "ready" },
      summary: "用 30 秒让人记住一件事：128 种语言首尾相接，每一棒打印下一棒，最后一棒打印回最初的 Ruby 程序。静音可懂，字幕承担全部信息。",
      points: [
        "128 个节点沿环疾驰，8 个 hero beat 放慢看真实转换",
        "蛇头追上蛇尾咬合，diff 无输出、退出码 0",
        "画面里的数字、文件名与代码片段全部从仓库读取"
      ],
      videoUrl: "https://www.bilibili.com/video/BV1wVmZziEqT/",
      embedUrl: "https://player.bilibili.com/player.html?isOutside=true&aid=117802144896996&bvid=BV1wVmZziEqT&cid=44535254453&p=1&autoplay=0",
      placeholder: "",
      scene: "scenes/uroboros/index.html",
      sceneLabel: "浏览器内实时预览（30 秒分镜）",
      sourcePaths: ["video/uroboros/index.html", "video/uroboros/extract-data.mjs", "plans/video-01-uroboros.md"]
    },
    {
      no: "02",
      id: "nested-dolls",
      kind: "技术解说",
      title: "128 层套娃",
      subtitle: "一个 13.7 KB 的 Ruby 文件，装下 128 个程序",
      duration: "2:06（126 秒）· 5 章 · 1920×1080 / 30fps",
      status: { label: "已发布 · B 站", tone: "ready" },
      summary: "一个 13.7 KB 的 Ruby 文件，依次生成 128 种语言的程序，最后又逐字节变回自己。2 分 06 秒技术解说：每一棒 = 打印模板 + 一整份下一棒源码；壳、折叠、ABBREV 与还原表、自检，最后按 uroboros.txt 的 # 洞把代码藏进蛇里。",
      points: [
        "壳：每一棒 = 打印模板 + 一整份下一棒源码（Rust / Scala 两例）",
        "折叠与缩写：127 层模板、13.7 KB 构成、ABBREV 12 项与 $&.ord % 86 % 20 还原表",
        "藏在蛇里：59×211 模板自动扩边成 61×223，再按 # 洞切块填入"
      ],
      videoUrl: "https://www.bilibili.com/video/BV1eQUHzoEzn/",
      embedUrl: "https://player.bilibili.com/player.html?isOutside=true&aid=117816690744887&bvid=BV1eQUHzoEzn&cid=44604261056&p=1&autoplay=0",
      placeholder: "",
      scene: "scenes/nested-dolls/index.html",
      sceneLabel: "浏览器内实时预览（126 秒 · 5 章）",
      sourcePaths: [
        "video/nested-dolls/index.html",
        "video/nested-dolls/extract-data.mjs",
        "video/nested-dolls/music.mjs",
        "video/nested-dolls/script.md"
      ]
    },
    {
      no: "03",
      id: "chrono-relay",
      kind: "玩法 · 年代重排 MVP",
      title: "Chrono-Relay",
      subtitle: "12 种语言，按首次出现年份首尾相接",
      duration: "2:10（130 秒）· 7 章 · 1920×1080 / 30fps",
      status: { label: "已发布 · B 站", tone: "ready" },
      summary: "「年代重排」第一版，主线为不带共享表 Q 的 Q-free 闭环：C 1972 → AWK 1977 → C++ 1985 → Perl 5 1987 → Bash 1989 → Python 3 1991 → JavaScript 1995 → Ruby 1995 → Go 2009 → Rust 2010 → TypeScript 2012 → Zig 2016 → 回到 C。2 分 10 秒、7 章：先以前导《在自打印里插进一种语言》（视频 02+）看原版 QR.rb 怎么插入一种语言，再进入 A–E 方案对比表交代取舍，最后跑唯一的实际实现——JS 用 f.toString() 自打印生成器，其余 11 棒是纯字面包装器，实测 12 跳逐字节相等且第二圈一致。",
      points: [
        "前导（C2 17–40 s）：视频 02+《在自打印里插进一种语言》——原版 QR.rb 13,664 B、91 个 CodeGen 子类、90 段带 PREV 洞的模板套出 128 棒；插入一种语言 = 写一个 CodeGen 子类 + 多折叠一层 + 多过一道 check + 重算压缩，128 棒变 129 棒仍闭合；它只改「多一棒」，本期改「顺序 + 实现」",
        "方案对比表（C3 40–61 s，仅文档与分镜）：A 共享表 Q（源码 111,826 B + 表 8,947 B，历史对照）、B Q-free（源码 59,131 B）、C 纯字面嵌套（无法闭环）、D 原版 QR.rb（128 棒 13,664 B，源码阅读）、E 自读文件（排除）；实际实现与后续画面只走 B",
        "Q-free 主线（无共享表）：唯一 JS 生成器 3,243 B 自打印 + 11 层字面包装（Ruby 6,961 B → … → Python 3,485 B → JS 3,243 B），源码合计 59,131 B，12/12 闭合 + 第二圈一致；demo 不再保留 Q 实现",
        "执行命令：C 用 gcc、C++ 用 g++；源码 3–7 KB · 纯 ASCII + LF；本阶段不含 Swift，纳入 C++ / JavaScript / TypeScript",
        "2 分 10 秒成片含程序化配乐（130.000 s AAC 48 kHz 立体声，-24.7 LUFS / 真峰值 -7.5 dBFS）；结尾多媒体预告涵盖 PNG、PostScript、MIDI 与 XSLT/SVG",
        "基准代码库：boltomli/quine-relay 的 plan/videos-and-remix 分支（上游 mame/quine-relay，MIT License）"
      ],
      videoUrl: "https://www.bilibili.com/video/BV1uyUpzHEGu/",
      embedUrl: "https://player.bilibili.com/player.html?bvid=BV1uyUpzHEGu&page=1",
      placeholder: "",
      scene: "scenes/chrono-relay/index.html",
      sceneLabel: "浏览器内实时预览（130 秒 · 7 章）",
      sourcePaths: [
        "video/chrono-relay/index.html",
        "video/chrono-relay/extract-data.mjs",
        "video/chrono-relay/trim-snapshot.mjs",
        "video/chrono-relay/music.mjs",
        "video/chrono-relay/script.md",
        "video/chrono-relay/run-snapshot.json",
        "demo/chrono-relay/README.md",
        "demo/chrono-relay/langs.mjs",
        "demo/chrono-relay/qfree.mjs",
        "demo/chrono-relay/run-qfree.mjs"
      ]
    },
    {
      no: "04",
      id: "media-relay",
      kind: "玩法 · 换介质接力",
      title: "换介质接力",
      subtitle: "Media Relay · 文本 ↔ 文档 / 图片 / 音频",
      duration: "2:14（134 秒）· 7 章 · 1920×1080 / 30fps",
      status: { label: "成片已导出 · 未发布", tone: "muted" },
      summary: "把「一棒」从「文本语言打印下一棒源码」扩展为「文档 / 图片 / 声音各自携带下一棒程序，按该介质的方式执行后打印下一棒源码」，最后回到 JS 生成器闭合成环。8 棒花插环：JS 文本 → PostScript 文档 → Ruby → Piet PNG 图片 → Python 3 → XSLT 文档 → Perl 5 → Vala/MIDI/Velato 音频 → 回到 JS；Q-free 无共享表，8/8 跳逐字节闭合、第二圈一致，源码合计 80,908 B。",
      points: [
        "文档棒：02_qr.ps 既是程序也是打印页——gs -dNODISPLAY 逐字节打印 Ruby 源码，gs -sDEVICE=pdfwrite 排出 1 页 792×612 横版 02_qr.pdf（9,857 B）",
        "图片棒：04_qr.php 生成 27728×128 真彩 Piet PNG（183,348 B），npiet 执行后打印 05_wrap.py（9,242 B）",
        "音频棒：Vala → 08_qr.mid（569,186 B / 71,145 音符）→ Velato 执行打印回 01_gen.js；成片把开头 8 个字符的 72 个音符慢放重排成 6.5 秒真出声（92.0–98.5 s）",
        "执行命令：gs + ruby + php/npiet + python3 + xsltproc + perl + valac/mono；134 秒成片含程序化配乐 + MIDI 慢放（-24.1 LUFS，21,972,812 B）"
      ],
      videoUrl: "",
      embedUrl: "",
      placeholder: "视频链接预留位 · 成片已导出未发布",
      sceneLabel: "分镜暂未上站（在仓库 video/media-relay/）",
      sourcePaths: [
        "video/media-relay/index.html",
        "video/media-relay/extract-data.mjs",
        "video/media-relay/music.mjs",
        "video/media-relay/midi-render.mjs",
        "video/media-relay/mix-audio.mjs",
        "video/media-relay/script.md",
        "demo/media-relay/README.md",
        "plans/media-relay-demo.md"
      ]
    },
    {
      no: "05",
      id: "selfprint",
      kind: "实验 · 工具链自画像",
      title: "九重自画像",
      subtitle: "Self-Print · 同一份 TypeScript 交给 11 条工具链",
      duration: "1:36（96 秒）· 6 章 · 1920×1080 / 30fps",
      status: { label: "HTML 分镜可播 · 成片未发布", tone: "ready" },
      summary: "同一份 TypeScript 文件 selfprint.ts（1,357 B）交给 11 条工具链，不写一行探测代码：每条工具链只把 Function.prototype.toString() 看到的自己和正常运行时输出打印出来。10 条成功、1 条报错，输出分成 9 组；后半段划清边界——自画像探针不是 quine，真 quine 判定只针对 80 B 的 quine.js（8 PASS / 3 FAIL），最后落到零依赖的 selfprint CLI（portrait / check / quine / list）。",
      points: [
        "10 条成功、1 条报错（Node 原生 strip-only 不支持 enum），输出分成 9 组；Bun 的 run 与 build 逐字节相同（468 B）",
        "差异来自转译与打印：tsc 4 空格并保留括号（510 B）、esbuild 字段后置（468 B）、swc 503 B、tsx 单行并注入 static{__name(...)}（410 B）、Babel 457 B，两条 minify 改名",
        "可擦除版 selfprint-strip.ts 在 11 条管线全部成功（7 组）；Node 用等量空格补位（298 B）",
        "自画像 ≠ quine：quine.js 80 B 单行，8/11 PASS、3 条 FAIL 均输在文本（78 B）",
        "selfprint CLI 0.1.0 零依赖：portrait / check / quine / list，退出码 0 / 1 / 2；96 秒成片含程序化配乐"
      ],
      videoUrl: "",
      embedUrl: "",
      placeholder: "视频链接预留位 · 成片已导出未发布",
      scene: "scenes/selfprint/index.html",
      sceneLabel: "浏览器内实时预览（96 秒 · 6 章）",
      sourcePaths: [
        "video/selfprint/index.html",
        "video/selfprint/extract-data.mjs",
        "video/selfprint/music.mjs",
        "video/selfprint/script.md",
        "plans/video-05-selfprint.md"
      ]
    }
  ],

  teaser: {
    title: "原版机制 · 源码与数据入口",
    body: "视频 02 不讲自造的演示环，只讲仓库原版 QR.rb 的真实机制。下面是本片数字与源码片段的直接入口：分镜里的每个数字都由 extract-data.mjs 从这些文件读取并断言，断言失败构建即失败。",
    cards: [
      {
        label: "实时分镜",
        title: "nested-dolls",
        text: "126 秒 / 5 章的单文件 HTML + Canvas 场景：壳、折叠、ABBREV、uroboros.txt 模板与 13.7 KB 的构成；数字与片段全部从仓库提取。",
        run: "node video/nested-dolls/extract-data.mjs",
        path: "video/nested-dolls/index.html"
      },
      {
        label: "原版生成器",
        title: "QR.rb",
        text: "13,664 字节 / 61 行 / 223 列 · sha256 01424c50ff47。读法：ruby QR.rb > QR.rs → rustc QR.rs … → QR2.rb = QR.rb（源码阅读，片中未运行 128 步）。",
        run: "ruby QR.rb > QR2.rb",
        path: "QR.rb"
      }
    ]
  },

  scenes: [
    {
      id: "uroboros",
      title: "Uroboros（30 秒）",
      desc: "视频 01 的单文件 HTML + Canvas 分镜：网页内实时播放，空格暂停、拖动逐帧。",
      href: "scenes/uroboros/index.html",
      status: { label: "可播", tone: "ready" }
    },
    {
      id: "nested-dolls",
      title: "128 层套娃（126 秒 · 技术解说）",
      desc: "视频 02 的 HTML + Canvas 分镜：5 章 126 秒——壳、Rust/Scala 两例、127 层折叠、13.7 KB 构成、ABBREV 与还原表、自检、uroboros.txt 模板与按洞填入；空格暂停、逐帧查看。",
      href: "scenes/nested-dolls/index.html",
      status: { label: "可播", tone: "ready" }
    },
    {
      id: "chrono-relay",
      title: "Chrono-Relay（130 秒 · 年代重排 MVP）",
      desc: "12 语言 Q-free 年代环的 HTML + Canvas 分镜：7 章 130 秒——标题环、1972–2016 年代轴、视频 02+ 前导（插入一种语言）、A–E 方案对比表、JS 自打印生成器 + 11 层字面包装、Q-free 12 跳实测表、含 MIDI/声音的多媒体接力预告；成片带程序化配乐。",
      href: "scenes/chrono-relay/index.html",
      status: { label: "分镜可播 · 已发布 B 站", tone: "ready" }
    },
    {
      id: "selfprint",
      title: "九重自画像 · Self-Print（96 秒 · 工具链自画像）",
      desc: "同一份 selfprint.ts 交给 11 条工具链的 HTML + Canvas 分镜：6 章 96 秒——3×3 九组输出、三条反作弊规则、11 条管线逐条点名、tsx / tsc / Node 指纹解读、quine.js 真 quine 边界（8 PASS / 3 FAIL）、selfprint CLI 与退出码；成片带程序化配乐，未发布。",
      href: "scenes/selfprint/index.html",
      status: { label: "分镜可播 · 成片未发布", tone: "muted" }
    }
  ],

  resources: [
    { label: "QR.rb（13,664 字节）", path: "QR.rb", kind: "blob" },
    { label: "src/code-gen.rb（模板与 check）", path: "src/code-gen.rb", kind: "blob" },
    { label: "src/QR.rb.gen.rb（折叠、钩子与压缩）", path: "src/QR.rb.gen.rb", kind: "blob" },
    { label: "src/uroboros.txt（59×211 洞模板）", path: "src/uroboros.txt", kind: "blob" },
    { label: "视频 02 脚本与交付说明（128 层套娃）", path: "video/nested-dolls/script.md", kind: "blob" },
    { label: "视频 02 原版机制版分镜脚本（在自打印里插进一种语言）", path: "video/insert-language/script.md", kind: "blob" },
    { label: "视频 03 分镜脚本（Chrono-Relay · 130 秒）", path: "video/chrono-relay/script.md", kind: "blob" },
    { label: "Chrono-Relay 实现说明、插入实验与实测", path: "demo/chrono-relay/README.md", kind: "blob" },
    { label: "Chrono-Relay 年代环规划（已实现 MVP）", path: "plans/chrono-relay-demo.md", kind: "blob" },
    { label: "视频 02 规划（原版机制版）", path: "plans/video-02-nested-dolls.md", kind: "blob" },
    { label: "视频 04 分镜脚本（换介质接力 · Media Relay · 134 秒）", path: "video/media-relay/script.md", kind: "blob" },
    { label: "Media Relay 玩法规划与 8 棒实测", path: "plans/media-relay-demo.md", kind: "blob" },
    { label: "视频 05 分镜脚本（九重自画像 · Self-Print · 96 秒）", path: "video/selfprint/script.md", kind: "blob" },
    { label: "视频 05 规划（九重自画像 · Self-Print）", path: "plans/video-05-selfprint.md", kind: "blob" },
    { label: "视频与玩法规划索引", path: "plans/README.md", kind: "blob" }
  ]
};
