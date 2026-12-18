// Quine Relay 视频系列 — 站点数据
//
// 更新文案或填入视频链接只需要改这个文件，页面（index.html / app.js）不用动。
// 视频链接槽位：每个 episode 可填 videoUrl（跳转链接）和 embedUrl（可嵌入播放器地址）。
// 填了 embedUrl 会直接嵌入播放器；若同时填了 videoUrl，播放器下方会附“在 B 站打开”的链接；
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
      { value: "13,725 B", label: "QR.rb · 整条接力环" },
      { value: "30 s", label: "视频 01 · 概念短片" },
      { value: "4:20", label: "视频 02 · 长片场景" }
    ]
  },

  about: {
    kicker: "ABOUT",
    title: "一个环，两条主线",
    lead: "一个 Ruby 程序，生成一个 Rust 程序，生成一个 Scala 程序……经过 128 种语言，最后打印回最初那份 Ruby 自己。",
    paragraphs: [
      "这个系列围绕 mame/quine-relay 的 128 语言 quine 接力环做两支视频和一组现场原型：先用 30 秒把“环”记住，再把环拆开，只讲一个操作——在自打印的中间插入一种语言。",
      "长片的重点是操作而不是语言清单：在环的一条边 A → B 中间插入新语言 X，变成 A → X → B，每一棒仍打印下一棒的全部字节，最后一棒仍打印回第一棒。视频后半追问一个更底层的问题：共享表 Q 是必需的吗？",
      "回答用四种方案摆在一张桌上：A 共享表 Q；B 无 Q 的字面嵌套 + 自引用生成器；C 纯字面嵌套；D QR.rb 的嵌套 + 自引用种子 + 压缩。A、B 在本机逐跳跑通（各 6 个阶段），C 用大小严格递减反证不能闭环，D 按仓库源码阅读呈现。"
    ],
    thread: [
      { label: "概念", title: "Uroboros", text: "30 秒短片：128 种语言，一个环；静音也看得懂。" },
      { label: "操作", title: "插入一种语言", text: "长片《在自打印里插进一种语言》：从 1 个 C 自打印出发，插到 5 种语言。" },
      { label: "对照", title: "Q 表是不是必需品", text: "视频后半：四方案对比，5 语言 21,517 B vs 7,147 B，QR.rb 13,725 B / 128 语言。" },
      { label: "预告", title: "Chrono-Relay 年代接力", text: "片尾预告的新方向；两支原型都已在仓库里跑通。" }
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
      embedUrl: "https://player.bilibili.com/player.html?isOutside=true&aid=117802144896996&bvid=BV1wVmZziEqT&cid=44535254453&p=1",
      placeholder: "",
      scene: "scenes/uroboros/index.html",
      sceneLabel: "浏览器内实时预览（30 秒分镜）",
      sourcePaths: ["video/uroboros/index.html", "video/uroboros/extract-data.mjs", "plans/video-01-uroboros.md"]
    },
    {
      no: "02",
      id: "insert-language",
      kind: "长片 · 主线",
      title: "在自打印里插进一种语言",
      subtitle: "把 128 层套娃拆开，只讲一个操作：插入",
      duration: "4:20（260 秒）· 5 章 · 1920×1080 / 30fps",
      status: { label: "场景已出片 · 可播", tone: "ready" },
      summary: "从 1 个 C 自打印程序出发，依次插入 Bash、Java、JavaScript、Go，每一步真实运行并逐字节核对。视频后半追问共享表 Q 是不是必需品，把四种闭环方案摆在一起比较。",
      points: [
        "插入 = 在边 A → B 上加一个节点 X：A → X → B，环仍闭合",
        "共享表 Q（demo/chrono-relay）与无 Q 原型（demo/qfree-ring）各 6 个阶段全部通过",
        "后半：纯字面嵌套为什么闭不了环；QR.rb 如何用嵌套 + 自引用种子 + 压缩做到 128 种语言 13,725 字节"
      ],
      videoUrl: "",
      embedUrl: "",
      placeholder: "视频链接预留位 · 待发布",
      scene: "scenes/insert-language/index.html",
      sceneLabel: "浏览器内实时预览（260 秒 · 5 章）",
      sourcePaths: [
        "video/insert-language/index.html",
        "video/insert-language/extract-data.mjs",
        "video/insert-language/measurements.json",
        "plans/video-02-nested-dolls.md",
        "plans/q-table-necessity.md"
      ]
    }
  ],

  teaser: {
    title: "片尾预告 · Chrono-Relay 年代接力",
    body: "视频 02 片尾预告里的新方向：按首次发布年份把语言排成环（C 1972 → Bash 1989 → Java 1995 → JavaScript 1995 → Go 2009 → C）。它只是预告的原型，不改变正片主题；两支原型都能在本机用 node 重跑。",
    cards: [
      {
        label: "共享表 Q 方案",
        title: "chrono-relay",
        text: "5 种语言闭环 + 6 阶段插入实验（含非闭合边的中间插入对照）。5 语言时 Q = 3,913 字节，环内源码合计 21,517 字节。",
        run: "node demo/chrono-relay/run.mjs",
        path: "demo/chrono-relay"
      },
      {
        label: "无 Q 方案",
        title: "qfree-ring",
        text: "去掉共享表 Q：JS 生成器用 f.toString() 重建自己的源码，其余语言只做字面包装。6 阶段闭合，5 语言环内源码合计 7,147 字节。",
        run: "node demo/qfree-ring/run.mjs",
        path: "demo/qfree-ring"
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
      title: "128 层套娃（旧版 · 190 秒）",
      desc: "旧版 128 层套娃长片的 190 秒 HTML 分镜，保留作历史对照；新一版规划已改为《在自打印里插进一种语言》。",
      href: "scenes/nested-dolls/index.html",
      status: { label: "归档 · 可播", tone: "muted" }
    },
    {
      id: "insert-language",
      title: "在自打印里插进一种语言（260 秒）",
      desc: "视频 02 的 HTML + Canvas 分镜：5 章 260 秒，冷开场、插入操作、转义约束、Q 表四方案对比与收尾；数字与源码摘录来自仓库，空格暂停、拖动逐帧。",
      href: "scenes/insert-language/index.html",
      status: { label: "可播", tone: "ready" }
    }
  ],

  resources: [
    { label: "QR.rb（13,725 字节）", path: "QR.rb", kind: "blob" },
    { label: "视频 02 规划：《在自打印里插进一种语言》", path: "plans/video-02-nested-dolls.md", kind: "blob" },
    { label: "研究报告：Q 表是不是必需品？", path: "plans/q-table-necessity.md", kind: "blob" },
    { label: "demo/chrono-relay（共享表 Q）", path: "demo/chrono-relay", kind: "tree" },
    { label: "demo/qfree-ring（无 Q 原型）", path: "demo/qfree-ring", kind: "tree" },
    { label: "视频与玩法规划索引", path: "plans/README.md", kind: "blob" }
  ]
};
