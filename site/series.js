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
      "本机没有 Ruby：视频 02《128 层套娃》与后续《在自打印里插进一种语言》的分镜都是仓库源码阅读，数字、模板、check 片段都读自 QR.rb、src/code-gen.rb、src/QR.rb.gen.rb、src/uroboros.txt、Makefile 与真实生成物大小快照，并带文件路径与行号。"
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
      id: "insert-language",
      kind: "长片 · 后续分镜",
      title: "在自打印里插进一种语言",
      subtitle: "回到原版 QR.rb：环是套出来的，插入就是多写一个子类",
      duration: "3:48（228 秒）· 5 章 · 1920×1080 / 30fps",
      status: { label: "HTML 分镜可播 · 成片未导出", tone: "ready" },
      summary: "回到原版 QR.rb 的真实机制：一个 13,664 字节的文件，91 个 CodeGen 子类、90 段带 PREV 洞的模板由 inject 从自引用种子折叠成 128 棒；每层先过 check 钩子、剥掉钩子、run_check 重放；最后 ABBREV、Re-Pair 与 uroboros.txt 挖洞把 4.69 MB 压回 13.7 KB。",
      points: [
        "每一棒 = 一段带 PREV 洞的模板；90 段模板由内向外折叠，91 个 CodeGen 子类覆盖 128 个语言文件/步",
        "每层套 check[...] 钩子，写文件前剥掉，run_check 重放整条链；6 门真实 check 带行号与代码",
        "插入一种语言 = 写一个 CodeGen 子类、多折叠一层、多过一道 check，再重算压缩；128 棒变 129 棒仍闭合"
      ],
      videoUrl: "",
      embedUrl: "",
      placeholder: "视频链接预留位 · 尚未导出成片",
      scene: "scenes/insert-language/index.html",
      sceneLabel: "浏览器内实时预览（228 秒 · 5 章）",
      sourcePaths: [
        "video/insert-language/index.html",
        "video/insert-language/extract-data.mjs",
        "video/insert-language/script.md",
        "plans/video-02-nested-dolls.md",
        "src/QR.rb.gen.rb",
        "src/code-gen.rb"
      ]
    },
    {
      no: "04",
      id: "chrono-relay",
      kind: "玩法 · 年代重排 MVP",
      title: "Chrono-Relay",
      subtitle: "12 种语言，按首次出现年份首尾相接",
      duration: "90 秒 · 5 章 · 1920×1080 / 30fps",
      status: { label: "HTML 分镜可播 · 成片未导出", tone: "ready" },
      summary: "片尾预告的「年代重排」第一版：C 1972 → AWK 1977 → C++ 1985 → Perl 5 1987 → Bash 1989 → Python 3 1991 → JavaScript 1995 → Ruby 1995 → Go 2009 → Rust 2010 → TypeScript 2012 → Zig 2016 → 回到 C。12 种语言全部本机现成、0 次安装，实测 12 跳逐字节相等且第二圈仍闭合。",
      points: [
        "共享表 Q 路线（玩法 demo，非原版 QR.rb 嵌套机制）：每棒 = pre[next] + Q + post[next]；合并早期「插入一种语言」实验（1 棒自打印逐次插入 + 非闭合边对照）",
        "12 阶段插入实测：共享表 Q 1,199 → 8,947 B；12 跳输出与下一棒源码逐字节相等，第二圈一致",
        "源码 9–10 KB · 纯 ASCII + LF；本阶段不含 Swift，纳入 C++ / JavaScript / TypeScript"
      ],
      videoUrl: "",
      embedUrl: "",
      placeholder: "视频链接预留位 · 尚未导出成片",
      scene: "scenes/chrono-relay/index.html",
      sceneLabel: "浏览器内实时预览（90 秒 · 5 章）",
      sourcePaths: [
        "video/chrono-relay/index.html",
        "video/chrono-relay/extract-data.mjs",
        "video/chrono-relay/script.md",
        "video/chrono-relay/run-snapshot.json",
        "demo/chrono-relay/README.md",
        "demo/chrono-relay/langs.mjs"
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
        text: "13,664 字节 / 61 行 / 223 列 · sha256 01424c50ff47。读法：ruby QR.rb > QR.rs → rustc QR.rs … → QR2.rb = QR.rb（本机无 Ruby，片中未运行 128 步）。",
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
      id: "insert-language",
      title: "在自打印里插进一种语言（228 秒 · 后续分镜）",
      desc: "下一支技术解说的 HTML + Canvas 分镜：5 章 228 秒——真实 QR.rb 文件卡、Rust/Scala 模板、inject 折叠 90 段模板、check 钩子与 run_check、写一个 CodeGen 子类、六门真实 check、4.69 MB 压回 13,664 字节的三道压缩、129 棒闭合；空格暂停、逐帧查看。",
      href: "scenes/insert-language/index.html",
      status: { label: "分镜可播 · 待出片", tone: "muted" }
    },
    {
      id: "chrono-relay",
      title: "Chrono-Relay（90 秒 · 年代重排 MVP）",
      desc: "零安装 12 语言年代环的 HTML + Canvas 分镜：5 章 90 秒——标题环、1972–2016 年代轴、共享表 Q 机制与 12 阶段插入、12 跳实测表、换介质接力预告；空格暂停、逐帧查看。",
      href: "scenes/chrono-relay/index.html",
      status: { label: "分镜可播 · 待出片", tone: "muted" }
    }
  ],

  resources: [
    { label: "QR.rb（13,664 字节）", path: "QR.rb", kind: "blob" },
    { label: "src/code-gen.rb（模板与 check）", path: "src/code-gen.rb", kind: "blob" },
    { label: "src/QR.rb.gen.rb（折叠、钩子与压缩）", path: "src/QR.rb.gen.rb", kind: "blob" },
    { label: "src/uroboros.txt（59×211 洞模板）", path: "src/uroboros.txt", kind: "blob" },
    { label: "视频 02 脚本与交付说明（128 层套娃）", path: "video/nested-dolls/script.md", kind: "blob" },
    { label: "视频 03 分镜脚本（在自打印里插进一种语言）", path: "video/insert-language/script.md", kind: "blob" },
    { label: "视频 04 分镜脚本（Chrono-Relay · 90 秒）", path: "video/chrono-relay/script.md", kind: "blob" },
    { label: "Chrono-Relay 实现说明、插入实验与实测", path: "demo/chrono-relay/README.md", kind: "blob" },
    { label: "Chrono-Relay 年代环规划（已实现 MVP）", path: "plans/chrono-relay-demo.md", kind: "blob" },
    { label: "视频 02 规划（原版机制版）", path: "plans/video-02-nested-dolls.md", kind: "blob" },
    { label: "视频与玩法规划索引", path: "plans/README.md", kind: "blob" }
  ]
};
