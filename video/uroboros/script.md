# 《Uroboros》30 秒概念短片 — 字幕版脚本与交付说明

对应规划：`plans/video-01-uroboros.md`（视频 1）。本目录是**实现产物**，不改 `plans/` 与仓库任何既有文件。

## 1. 本版规格

| 项 | 值 |
| --- | --- |
| 成片 | `out/uroboros-16x9.mp4`（静音主版，无音轨，32,070,209 字节）/ `out/uroboros-16x9_bgm.mp4`（配乐版，视频流与主版逐包相同，另含 AAC 配乐，32,813,637 字节） |
| 时长 / 画幅 / 帧率 | 30.000 s（900 帧）· 1920×1080 · 30 fps |
| 编码 | H.264 High，yuv420p（tv / bt709），CRF 15，约 8.6 Mbps，faststart，约 32.1 MB |
| 音轨 | 静音主版 **无**（`-an`）；配乐版为 AAC-LC 192 kbps / 48 kHz / 立体声，实测 **-19.0 LUFS**（LRA 10.5 LU）、真峰值 **-2.3 dBFS**。解说仍由画面内嵌字幕承担 |
| 配乐 | `out/uroboros-bgm.wav`（30.000 s、48 kHz、16-bit 立体声）；由 `music.mjs` 纯程序化合成（振荡器 + 噪声 + Schroeder 混响），无采样、无外部素材、无版权问题，重跑同字节 |
| 字幕 | 烧录在画面内：中文主字幕 40px + 英文副字幕 21px；另附 `out/uroboros.srt`（中英双行）供后期对位 |
| 制作方式 | 单页 Canvas 2D 确定性渲染 `render(t)` → headless Edge（CDP）逐帧取图 → ffmpeg 编码；配乐由 `music.mjs` 合成后以 `-c:v copy` 封装；**未使用任何视频模型、音乐模型或 npm 包** |
| 海报 | `out/poster.png`（尾卡 1920×1080 静帧） |

## 2. 时间轴（画面 / 屏显 / 字幕）

| 时间 | 画面 | 屏显文字 | 字幕（中 / 英） |
| --- | --- | --- | --- |
| 0.0–1.3 s | 终端提示符，逐字敲入 `ruby QR.rb`，回车后命令行变暗 | `$ ruby QR.rb` | 0.30–3.00 s：128 种语言，一个环。/ 128 languages. One loop. |
| 1.45–2.7 s | 标题砸入（缩放回弹 + 轻微闪白） | `128 languages.` / `One loop.` | 同上 |
| 2.7–3.0 s | 淡出 | — | 同上（3.00 结束） |
| 3.0–5.2 s | 8,734 个 `#` 粒子从噪点旋入，汇聚成 `src/uroboros.txt` 的 59×211 掩码；负空间显出蛇形 | 左上角标（8.0 s 起才显示） | 3.00–8.00 s：一个 Ruby 程序，生成…… / One Ruby program generates… |
| 5.25–6.75 s | 镜头向掩码中蛇身处的代码区域推近 2.55×；点阵渐变为 `QR.rb` 的真实字符 | — | 同上 |
| 6.45–8.0 s | 底部浮出节选卡片，高亮第 1 行开头的 `eval$s=%q(eval(%w(` | `QR.rb 第 1 行（节选）· 13,725 字节 · 61 行` + 第 1 行前 96 字符 | 同上 |
| 8.0–20.0 s | 128 节点彩环疾驰（外圈进度弧 + 节点点亮 + 白色彗星 + 环心 `STEPS nnn / 128`）。每 1.5 s 一个 beat：前 0.45 s 疾驰（右侧 `RUNNING` ticker 显示真实 `from → to` 与输出文件名），后 1.05 s **hero 停顿**——圆环淡成水印，全屏铺开该步产出文件的真实代码或介质具象（见 §3），右上出现文件页眉（扩展名徽标 / 文件名 / 源码出处 / 性质标签），转换卡落在右侧玻璃面板上 | 环心 `STEPS nnn / 128`；页眉 `QR.xx`、`src/code-gen.rb:行号 · class …`、标签 `真实模板源码` / `真实文件原文` / `示意 · 音符即程序` 等；卡片 `STEP nnn / 128`、`A → B`、`输出 QR.xx`、注释 | 8.00–14.00 s：每一棒，输出下一棒的源码。/ Each program prints the source of the next. · 14.00–20.00 s：128 种语言，一棒接一棒。/ 128 languages, one baton after another. |
| 19.00–20.0 s | 第 128 步停顿，节点全部点亮，双圈闭环脉冲（青绿 + 琥珀） | `128 / 128` | 同上（20.00 结束） |
| 20.0–20.3 s | 环淡出，终端面板淡入 | — | 20.00–25.00 s：回来了，一模一样。/ Back to the start — byte for byte. |
| 20.45–21.4 s | 敲入 `diff QR.rb QR2.rb`，回车后无输出 | `$ diff QR.rb QR2.rb` | 同上 |
| 22.08–22.6 s | 敲入 `echo $?` | `$ echo $?` | 同上 |
| 22.72–23.35 s | 输出 `0`（放大回弹 + 发光），随后出现绿色对勾说明 | `0`　`✓ 两个文件逐字节相同` | 同上 |
| 24.82–25.0 s | 终端淡出，切尾卡 | — | 25.00–29.40 s：基于 mame/quine-relay 构建 / github.com/mame/quine-relay · MIT License |
| 25.0–29.15 s | 左：`langs.png` 反色后以 screen 混合叠在深色底上（缓慢推近 1.0→1.02）；右：标题与署名逐行错峰上浮 | `QUINE RELAY` / `128 languages.` / `One loop.` / `Built on mame/quine-relay` / `github.com/mame/quine-relay` / `MIT License · Yusuke Endoh (@mametter), @hirekoke` | 同上 |
| 29.05–30.0 s | 画面压暗，回到 `$ █` 闪烁光标（与 0.00 s 首帧位置、闪烁相位一致，可无缝循环） | `$ █` | 29.40 结束 |

## 3. Hero 停顿：背景直接铺开“这一棒的文件”（8 个）

每个 beat 长 1.5 s：前 0.45 s 疾驰（ticker），后 1.05 s 停顿展开文件背景 + 转换卡。8 个 hero 全部逐条对照 `Makefile` 解析结果（步骤号、相邻两棒、输出文件名均由脚本断言）。

| # | 停顿窗口 | STEP | 转换卡 | 输出文件 | 背景铺的是什么 | 来源 / 行号 | 卡下注释 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 8.45–9.50 s | 001 | Ruby → Rust | `QR.rs` | 真实模板源码（6 行），橙色高亮 `fn main(){print!("{}",#{E[PREV]})}` | `src/code-gen.rb:1760-1765` · class Rust | — |
| 2 | 9.95–11.00 s | 003 | Scala → Scheme | `QR.scm` | 真实模板源码（6 行），紫色高亮 `((display"#{e[PREV]}"))` | `src/code-gen.rb:1733-1738` · class Scheme | — |
| 3 | 11.45–12.50 s | 007 | Shakespeare → S-Lang | `QR.sl` | 真实模板源码（24 行），琥珀色高亮剧本台词行：`#The Relay of Quine.`、`#Ajax, a man.`、`#[Enter Ajax and Ford]`、`Speak thy mind.` 等 | `src/code-gen.rb:1699-1722` · class Scilab_Sed_Shakespeare_SLang 的 `f(...)` 模板段 | Shakespeare：用英语台词写成的程序 |
| 4 | 12.95–14.00 s | 019 | Vala → Velato | `QR.mid` | **MIDI 钢琴卷帘（示意）**：12 行音高（60–71）网格 + 音符块（每源字节 9 个音：固定引子 5 + 派生 3 + 尾音 1）+ 扫描播放头；顶部真实字段条 `MThd · format 0 · 1 track · 480 ticks/beat · note-on 0x90 · 音高 60–71 · 力度 90 · FF 2F` | `src/code-gen.rb:1571` · class Vala_Velato（写出 QR.mid） | Velato：程序写在 MIDI 乐谱里 |
| 5 | 14.45–15.50 s | 111 | Octave → Ook! | `QR.ook` | **Ook! 词法墙（示意）**：QR.ook 的生成式只产出 `Ook.` 与 `Ook!` 两种词，整屏只用这两种词排列，少数词高亮 | `src/code-gen.rb:284` · class Octave_Ook（生成 QR.ook） | Ook! 只有三种词：Ook. Ook? Ook! |
| 6 | 15.95–17.00 s | 118 | PHP → Piet | `QR.png` | **PNG / Piet 像素色块墙（示意）**：33×11 色块马赛克，`$t="\xc0\0\xff"` 经 `$t[2].$t[$c%3%2].$t[$c%3]` 实际只取到 3 色（#FFC0C0 / #FF0000 / #FFC0FF）+ 黑色空隙，带呼吸脉冲；顶部条 `PNG  89 50 4E 47 0D 0A 1A 0A  IHDR（宽 × 128 · 8-bit RGB）  IDAT  IEND` | `src/code-gen.rb:166` · class PHP_Piet（生成 QR.png） | Piet 程序是一张 PNG 图片 |
| 7 | 17.45–18.50 s | 124 | Python → R | `QR.R` | 真实模板源码（21 行），蓝色高亮 `R --slave -f QR.R > OUTFILE`、`print('cat("')`、`r=fput(char(%d))` 等 | `src/code-gen.rb:93-113` · class Python_R_Ratfor_Rc_REXX | — |
| 8 | 18.95–20.00 s | 128 | REXX → Ruby | `QR2.rb` | **真实文件原文**：`QR.rb` 前 26 行（每行 223 字符，共 61 行 / 13,725 字节），第 1 行蛇头 `eval$s=%q(eval(%w(` 琥珀色高亮 | `QR.rb`（第 128 步输出 `QR2.rb`，与之逐字节相同） | 最后一棒：回到最初的 Ruby |

设计说明：

- **普通代码文件**（`QR.rs` `QR.scm` `QR.sl` `QR.R` `QR2.rb`）：中间文件本身不在仓库里（要跑完整 128 步才会生成），因此背景铺的是仓库里定义该文件的**真实源码** `src/code-gen.rb` 对应 class / 模板段，行号即仓库真实行号；最后一个 `QR2.rb` 直接铺仓库里真实的 `QR.rb` 原文。
- **特殊介质**（`QR.mid`、`QR.png`、`QR.ook`）：把介质本身画出来——钢琴卷帘、Piet 像素色块、Ook! 词法墙；画面上都有 `示意` 标签（`示意 · 音符即程序` / `示意 · 像素即程序` / `示意 · 程序本体`）和底部一行说明，不冒充真实运行时产物；其中的头字段（MIDI `MThd`/`480`/`0x90`/音高 60–71/力度 `90`/`FF 2F` 与每源字节 9 音、PNG 签名/IHDR 128 行高/3 色 + 黑调色板、QR.ook 只用 `Ook.` / `Ook!` 两词的生成式）都来自 `src/code-gen.rb` 的真实模板代码。
- 停顿期间圆环降为约 26% 亮度的水印、计数器降到约 4%，让背景文件/介质成为主体；卡片放在不透明度 0.88 的玻璃面板上保证可读；每个 beat 有独立主题色（页眉徽标、标签、细线、面板描边、卡片竖条同色），8 个 beat 不再千篇一律。
- 与规划的分工差异：`plans/video-01-uroboros.md` 的 hero 里普通语言包含 `Perl 5`（第 116 步）；本版为把 MIDI 这一奇观介质具象化，改为 `Vala → Velato`（第 19 步，产出 `QR.mid`）。普通语言 hero 仍保留 4 个（Rust / Scheme / S-Lang / R），奇观介质 4 个（MIDI / Ook! / PNG / 第 128 步真实 `QR.rb`）。

## 4. 配乐与后期配音

配乐已完成：`out/uroboros-bgm.wav` 由 `music.mjs` 程序化合成（确定性，重跑同字节），再用 `-c:v copy` 封进 `out/uroboros-16x9_bgm.mp4`；`out/uroboros-16x9.mp4` 保留为静音主版，方便换曲或以后叠配音。

- **音乐设计**（A 小调 / C 大调，80 BPM；脉冲网格锚定 8.0 s，所以 8 个 hero beat 正好落在 8.0 + 1.5k）：
  - 0–3 s：Am(add9) pad 从静默淡入（1.35 s attack）；0.30–1.04 s 每敲一个字符一下轻滴答（10 下），1.28 s 回车，1.45 s 标题砸入配 sub boom（64→40 Hz）+ 噪声冲击 + 高音铃。
  - 3–8 s：Fmaj7 → G6(add9)；3.0–5.0 s 聚拢气声，5.25–6.75 s 推近 whoosh，6.5 s 节选卡两音铃（E5 / C6），6.6–8.0 s 噪声 riser 把能量推向 8.0 s。
  - 8–20 s：每 3 s 一个和弦（Am – Fmaj9 – C(add9) – G6）；bass pluck 每 0.75 s 一下（8.0 + 0.75k），八分滴答每 0.375 s 一下；每个 beat 前 0.45 s 是 fly whoosh，8.45 + 1.5k 落一个主角铃音（旋律 E5–A5–C6–A5–G5–D6–B5–G5，全部是所在和弦内音；铃音前那个八分滴答压到 0.008 让铃音读作重拍，铃音振幅 0.112，MIDI hero 因叠琶音降为 0.075）。
  - MIDI hero（12.98 s 起）：音乐盒琶音取 `Vala_Velato` 的真实音符序列——`QR.rb` 前 2 个字节按 `a={0,9,7,4,5,c/100*7/6+1,c%100/10*7/6+1,c%10*7/6+1,7}` 每字节 9 个音、音高 60+v，共 18 音，高八度、弱音量（避免 60–71 的半音簇压过 pad）。
  - 19.00 / 19.14 s：闭环双铃（A5+E6、A6）+ sub boom；20.0 s 转场 whoosh + boom。
  - 22.72 s `0` 出现：C add9 三连铃（E5→G5→C6），23.08 s 一声轻 G6 对勾；25.0 s 尾卡 boom + 旋律回声（E5–A5–C6–A5–G5–C6），29.15 s 收尾 E5，主淡出在 29.80 s 归零。
- **实测**（ffmpeg `ebur128=peak=true`）：WAV 与封装后 MP4 音轨均为 **-19.0 LUFS**（MP4 音轨 LRA 10.5 LU）、真峰值 **-2.3 dBFS**（未削波）；AAC 解码相对源 WAV 互相关偏移 **0 采样**；首 50 ms / 末 50 ms 均低于 -90 dBFS，可随画面无缝循环；MP4 总时长 30.000 s（视频 900 帧 + AAC 30.000 s）。频谱图复核无静音断档。`node music.mjs` 连跑两次 WAV SHA-256 相同（`6663B409…`）；配乐版与静音主版的视频流 `-map 0:v -c copy -f md5 -` 同为 `b5603902…`。
- **重新生成配乐并封装**：`node music.mjs` → `out/uroboros-bgm.wav`；再 `ffmpeg -y -i out/uroboros-16x9.mp4 -i out/uroboros-bgm.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart out/uroboros-16x9_bgm.mp4`。
- **叠配音（尚未做）**：以静音主版为底，把配音与 `out/uroboros-bgm.wav` 混合并压低配乐：`ffmpeg -i out/uroboros-16x9.mp4 -i voice.wav -i out/uroboros-bgm.wav -filter_complex "[1:a]volume=1.0,aformat=channel_layouts=stereo[v];[2:a]volume=0.25[m];[v][m]amix=inputs=2:normalize=0[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 out/uroboros-16x9_voiced.mp4`（已用 30 s 测试正弦跑通，输出 30.000 s、AAC 立体声）。字幕时间码见 `out/uroboros.srt`（中英双行，6 条）；若要出“无字幕版”叠硬配音，把 `index.html` 的 `drawSubs(t)` 调用去掉重渲染即可。
- **换曲**：想用外部授权曲目或另一种风格，把音轨换成新的 WAV 后套用上一条“封装”命令即可，不必重渲染视频。

## 5. 事实核对（全部由脚本从仓库读取并断言）

| 画面里的数据 | 来源 | 断言 / 实测 |
| --- | --- | --- |
| 128 个步骤、每步 `from → to` 与输出文件名 | `Makefile` 的 `@echo "##  N: A -> B  ##"` 与其所在规则的目标名（第 31 步为小写 `qr.adb`） | 数量 = 128；编号 1..128 连续；相邻步骤 `to` 与下一步 `from` 首尾相接；第 1 步 `Ruby→Rust / QR.rs`，第 19 步 `Vala→Velato / QR.mid`，第 111 步 `Octave→Ook! / QR.ook`，第 118 步 `PHP→Piet / QR.png`，第 128 步 `REXX→Ruby / QR2.rb` |
| 8 个 hero | 上表的 8 个步骤号 | `HERO_CFG` 逐条与解析结果比对（含 `.mid / .png` 扩展名与 `target` 一致性），不一致即 `extract-data.mjs` 失败退出 |
| 5 段背景代码（QR.rs / QR.scm / QR.sl / QR.R / QR2.rb） | `src/code-gen.rb`（除 QR.rb 外） | 按锚点切片并断言关键字：`fn main(){print!(`、`((display"#{e[PREV]}"))`、`#[Enter Ajax and Ford]` + `Speak thy mind.` + `variable s="`、`R --slave -f QR.R > OUTFILE` + `r=fput(char(%d))`；行号由脚本实时定位后写入页眉（Rust→1760、Scheme→1733、S-Lang→1676 / 模板段 1699–1722、Python_R→93） |
| `QR.rb` 13,725 字节 / 61 行 / 223 字符每行 | `QR.rb` | 字节数 = 13725；换行 61；第 1 行以 `eval$s=%q(eval(%w(` 开头；节选为前 96 字符 |
| MIDI 头与音符字段 | `src/code-gen.rb:1587-1591`（class Vala_Velato） | `{19796,26724,0,6,0,1,480,19796,29291,…}` → `4D 54 68 64`(`MThd`)、长度 6、format 0、1 track、division 480；`19796,29291` → `MTrk`；`{144, v=15450+v*256, 384, v}` → note-on `0x90`、音高字节 `60+v`（`15450=0x3C5A`，高位 60、低位 90 即力度）；数组 `a={0,9,7,4,5,c/100*7/6+1,c%100/10*7/6+1,c%10*7/6+1,7}` 共 9 项，内层 `foreach(int v in a=…)` 对每个源字节 c 发 9 个 note-on：固定引子 5 个（0,9,7,4,5 → 60,69,67,64,65）+ 十进制三位派生 3 个（`c/100`、`c%100/10`、`c%10` 各算一次，最大 9*7/6+1=11 → 71）+ 尾音 1 个（7 → 67），全曲音高 60–71，每个源字节 9 个音符；`{255,12032}` → `FF 2F` |
| PNG 结构 / 调色板 / 行高 | `src/code-gen.rb:166-196`（class PHP_Piet） | `echo"\x89PNG\r\n\x32\n"` → 89 50 4E 47 0D 0A 1A 0A；`$t="\xc0\0\xff"` 取色 `$t[2].$t[$c%3%2].$t[$c%3]`：`$c%3`∈{0,1,2}、`$c%3%2`∈{0,1,0}，枚举只有 `\xff\xc0\xc0`(#FFC0C0) / `\xff\x00\x00`(#FF0000) / `\xff\xc0\xff`(#FFC0FF) 3 色（背景与空位写 `\0\0\0` 黑）；`pack("NNCV",$w+2,128,8,2)` 的 IHDR → 高 128、8-bit、RGB；`IDAT`（`gzcompress`）、`IEND`；`npiet QR.png` 执行 |
| Ook! 词表与 QR.ook 生成式 | `src/code-gen.rb:284-297`（class Octave_Ook）；`vendor/ook-to-bf.rb` | Octave 模板 `'Ook' char(46-13*(k<0)) ' '`：k 为整数，k≥0 时 `char(46)` = `.`、k<0 时 `char(33)` = `!`（不会出现 `?`），再加固定的 `'Ook! Ook. '`，所以 QR.ook 只含 `Ook.` 与 `Ook!` 两种词；Ook! 语言本身三种词 `Ook.` / `Ook?` / `Ook!` 由 `vendor/ook-to-bf.rb` 的 `T` 词表证实（键 `.? ?. .. !! .! !. !? ?!` 覆盖 `.` `!` `?` 三种字符），卡下注释即此意 |
| 卡下注释 ① Shakespeare 是英语剧本 | `src/code-gen.rb:1689-1719` | 模板本身是一段英语台词体剧本：`[Enter Ajax and Ford]`、`You are as bad as… a son.Speak thy mind.`、`[Exeunt]` |
| 卡下注释 ② Velato 是 MIDI 乐谱 | `src/code-gen.rb:1571-1595` | `File = ["QR.vala", "QR.mid"]`，`mono vendor/local/bin/Vlt.exe /s QR.mid` 解释执行 |
| 尾卡 `langs.png` 与署名 | `langs.png`；`README.md` 的 License 节 | README 载明 MIT License（`vendor/` 除外），版权行 `Yusuke Endoh (@mametter), @hirekoke` |
| 字幕 `diff QR.rb QR2.rb` / `echo $?` → 0 | 计划分镜与 `Makefile` 的 `diff -s QR.rb QR2.rb` 校验 | 终端为示意动画，不伪称本机真跑过 128 步；本机无 ruby / 128 种解释器 |

注：计划文档里写 `QR.rb` 62 行；实测换行 61 个（61 行内容 + 结尾换行），画面按实测显示 61 行。

## 6. 重新生成

环境：Node v22.22.3、ffmpeg 9.1、Microsoft Edge 159（headless，经 CDP 驱动；`render.mjs` 默认路径，可用 `--edge` 或 `EDGE_PATH` 覆盖）。无需 npm install。

```powershell
cd D:\exp\quine-relay\video\uroboros
node extract-data.mjs                 # 重新解析仓库 -> data.js（含 langs.png 内嵌）+ out/uroboros.srt
node render.mjs                       # 整片 -> out/uroboros-16x9.mp4（静音主版，约 35 秒）
node music.mjs                        # 合成配乐 -> out/uroboros-bgm.wav（约 2 秒）+ 同步报告
ffmpeg -y -i out/uroboros-16x9.mp4 -i out/uroboros-bgm.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart out/uroboros-16x9_bgm.mp4
node render.mjs --stills 8.95,13.45,16.45,19.45   # 只出 PNG 静帧到 out/check/ 供抽检
```

浏览器直接打开 `index.html` 是带播放条 / 时间轴的实时预览（空格播放暂停、左右方向键逐帧、拖动进度条）。`?export=1` 为导出模式。改字幕 / 改 hero / 改时间点只动 `extract-data.mjs` 里的 `SUBS`、`HERO_CFG`。预览页已在 headless Edge 实测：自动播放、暂停、拖动到指定帧均正常，无控制台报错。

## 7. 本版未做 / 后续可选

- 竖版 9:16（需按同一 `render(t)` 重新排版，不是裁切）与 GIF / WebM 循环版（计划中的可选项）。
- 配音（配乐已在本轮完成，见 §4）；人声解说按 §4 的混音命令叠加。
- “真实跑 128 步”的终端录屏与真实中间文件截图（需先验证 Docker / WSL 环境，计划中本就是待定项）。

## 8. 验收自检（对照计划 §10）

- 规格：ffprobe 实测 30.000 s、900 帧、1920×1080、30 fps、H.264 High、yuv420p（tv / bt709）、无音轨。
- 静音可懂：中英字幕贯穿全片；画面里出现的每个数字、步骤号、语言名、文件名、代码、字段都能在仓库对应文件里核对（见 §5）；示意画面都带 `示意` 标签与底注。
- 循环：尾段压暗回到 `$ █` 光标，与首帧的提示符位置和闪烁相位一致，可无缝循环。
- 过渡：场景淡出 / 淡入首尾相接；在成片 MP4 中抽取 0 / 8.47 / 12.57 / 20.07 / 25.07 / 29.5 s 帧（首帧、转场 ticker、进入终端、尾卡淡入、回到光标）复核，无重影叠加；hero 切换时 backdrop、页眉、卡片、圆环水印同步淡入淡出。
- Hero 画面：在成片 MP4 中抽取 8 个 hero 停顿帧（8.97 / 10.47 / 11.97 / 13.47 / 14.97 / 16.47 / 17.97 / 19.47 s，对应 Rust / Scheme / S-Lang / MIDI / Ook! / PNG / R / QR.rb）逐一抽检：代码行号、高亮、页眉、标签、字幕均清晰可读，圆环水印与计数器不遮挡正文；Ook! 词墙只出现 `Ook.` 与 `Ook!`（无 `undefined`、无 `Ook?`），PNG 色块墙只出现 #FFC0C0 / #FF0000 / #FFC0FF + 黑，MIDI 卷帘为 60–71 音高、每源字节 9 音。
- 预览页：headless Edge 实测自动播放推进、点击暂停冻结、拖动到第 495 帧显示 `16.50 / 30.00`，无控制台异常 / 报错。
- 配乐（`out/uroboros-16x9_bgm.mp4`）：视频 900 帧、30.000 s、视频流 MD5 与静音主版相同；音频 AAC-LC 192 kbps / 48 kHz / 立体声 30.000 s，ebur128 实测 -19.0 LUFS、LRA 10.5 LU、真峰值 -2.3 dBFS；AAC 解码与源 WAV 互相关偏移 0 采样（音画对齐由逐采样封装保证，未在 MP4 解码流上逐事件重测）；源 WAV 的 `music.mjs` 同步报告显示关键起音点相对前 120 ms 的能量跃升：1.45 s +31.7 dB、8.0 s +17.9 dB、8 个 hero 铃音 +5.9…+14.1 dB（MIDI hero 叠琶音，最低 +5.9 dB）、19.0 s +15.0 dB、20.0 s +9.4 dB、22.72 s +9.6 dB、25.0 s +21.9 dB；首尾 50 ms 低于 -90 dBFS；`node music.mjs` 连跑两次 WAV SHA-256 一致。注：配乐为程序化合成，以上均为测量与乐理核对，未经人耳试听。
