// Shared timeline for video 05 (Self-Print / 九重自画像).
// Imported by extract-data.mjs; copied into data.js for index.html.
export const FPS = 30;
export const DURATION = 96;

export const CHAPTERS = [
  { id: "C0", name: "冷开场", a: 0, b: 12 },
  { id: "C1", name: "规则", a: 12, b: 25 },
  { id: "C2", name: "九种自画像", a: 25, b: 53 },
  { id: "C3", name: "读指纹", a: 53, b: 64 },
  { id: "C4", name: "真 quine 判定", a: 64, b: 78 },
  { id: "C5", name: "CLI 与收尾", a: 78, b: 96 }
];

export const CUES = {
  C0: { title: 0.3, src: 3.1, grid: 8.2, out: 11.75 },
  C1: { rules: 12.3, source: 15.62, layers: 19.42, out: 24.65 },
  C2: {
    list: 25.15, bun: 26.2, deno: 29.2, node: 32.0, tsc: 35.1, esbuild: 38.0,
    swc: 40.8, tsx: 43.6, babel: 46.5, minify: 49.3
  },
  C3: { q0: 53.3, q1: 56.1, q2: 58.9, q3: 61.6, done: 63.95 },
  C4: { notQuine: 64.3, source: 67.3, run: 70.6, matrix: 71.9, fail: 74.6, out: 77.5 },
  C5: { cli: 78.32, cmds: 81.0, demo: 83.7, boundary: 88.5, closing: 91.4, credits: 93.7 }
};

// Subtitles: each entry is two lines (rendered in-video and written to out/selfprint.srt).
export const SUBS = [
  { a: 0.20, b: 2.95, text: "同一份 TypeScript，交给 11 条工具链，\n0 行探测代码。" },
  { a: 3.15, b: 5.55, text: "selfprint.ts：1,357 字节，\n一份真实的 TypeScript 源码。" },
  { a: 5.65, b: 8.05, text: "每条工具链只把 toString() 看到的自己\n打印出来，不写一行探测。" },
  { a: 8.25, b: 11.70, text: "10 条成功、1 条报错，输出分成 9 组：\n源码没变，自画像各不相同。" },
  { a: 12.35, b: 15.50, text: "规则三条：同一份源码；不探测工具链；\n只让工具链自己的表示说话。" },
  { a: 15.65, b: 19.35, text: "类型擦除、enum/namespace 降级、printer 缩进——\n差异不是猜的，是转译留下的。" },
  { a: 19.45, b: 24.55, text: "同一段源码过同一条流程：\nprinter 和 minify 各留下一份指纹。" },
  { a: 26.25, b: 29.10, text: "Bun：run 与 build 都是 468 B，\n逐字节完全相同。" },
  { a: 29.25, b: 31.95, text: "Deno 465 B，与 Bun 只差两处：\n空格和 (x)=>。" },
  { a: 32.05, b: 35.05, text: "Node 26 只做 strip-only：enum 直接报错；\n可擦除版用等量空格补位。" },
  { a: 35.15, b: 37.95, text: "tsc 用 4 空格缩进，还保留括号；\n只有它真的做类型检查。" },
  { a: 38.05, b: 40.75, text: "esbuild 把类字段搬到 constructor 后；\n同样 468 B，文本却不同。" },
  { a: 40.85, b: 43.55, text: "swc 也是 4 空格，但写成 ){ 和 (x)=>，\n503 B。" },
  { a: 43.65, b: 46.45, text: "tsx 压成一行，还注入\nstatic{__name(this,\"Counter\")}。" },
  { a: 46.55, b: 49.25, text: "Babel 的类里只剩 #n，\n箭头写成 x => x + 1。" },
  { a: 49.35, b: 52.40, text: "两个 minify 都改名：Bun 是 class t，\nesbuild 是 class u。" },
  { a: 53.35, b: 56.05, text: "读指纹：这段匿名输出，\n来自哪条工具链？" },
  { a: 56.15, b: 58.85, text: "tsx：static{__name(this,\"Counter\")}，\n只有它注入这个命名辅助。" },
  { a: 58.95, b: 61.55, text: "4 空格缩进加保留括号：这是 tsc。" },
  { a: 61.65, b: 63.90, text: "类型位换成等量空格：Node strip-only。" },
  { a: 64.35, b: 67.25, text: "但自画像不是 quine：quine 要求\n输出逐字节等于源文件。" },
  { a: 67.35, b: 70.55, text: "这份 80 字节的 quine.js 用 f.toString()\n重建自己：不读文件，不靠分支。" },
  { a: 70.70, b: 74.40, text: "11 条管线里 8 条原样打印自己，\n3 条把它改坏。" },
  { a: 74.60, b: 77.30, text: "3 条 FAIL 都输在文本：改名、去空格，\n输出都是 78 B。" },
  { a: 78.40, b: 80.95, text: "这就是 selfprint CLI：零依赖，单文件，\n镜像自带。" },
  { a: 81.05, b: 83.65, text: "四条命令：看自画像、判一致、固定点、环境。" },
  { a: 83.80, b: 88.45, text: "check 可以接进 CI：期望一致返回 0，\n不一致返回 1；宿主用 --image 调完整工具链。" },
  { a: 88.60, b: 91.35, text: "只覆盖这 11 条管线，\n版本固定 2026-12-21。" },
  { a: 91.50, b: 93.65, text: "源码没变，变的是工具链留下的表示。" }
];
