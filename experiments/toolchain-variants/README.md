# toolchain-variants 实验镜像

同一份源码交给不同编译器 / 运行时 / 转译器时，**不探测任何编译器或运行时名称、版本，不按工具链写条件分支**，只让工具链自身留下的表示（`Function.prototype.toString()` 返回的源码文本、enum / namespace 降级结果、实现定义的函数签名文本）决定输出。本目录是独立实验镜像 `toolchain-variants:local`，不进入 `demo/media-relay` 镜像；本轮重点是 Bun 1.5.0 这类最新 JS/TS 运行时。

## 反作弊约定

- `probes/selfprint.ts`、`probes/selfprint-strip.ts`、`probes/cpp/pretty.cpp` 内没有 `bun` / `deno` / `node` / `swc` 等名字、`process.versions`、`navigator`、`#ifdef __clang__`、`__has_*` 或任何读版本后选分支的代码。
- 版本探测只存在于运行器 `run-probes.mjs` / `run-cpp.mjs` 的元数据区，不参与探针输出。
- 差异来自字符串化 / 降级本身：同一行源码经过不同工具链后留下的文本不同。

## 镜像内容

| 工具 | 镜像内实测版本 | 来源 |
| --- | --- | --- |
| node / npm | v26.15.1 / 11.21.3 | nodejs.org tarball，校验 SHASUMS256.txt |
| bun | 1.5.0 | GitHub release zip，校验 SHASUMS256.txt |
| deno | 2.9.9（内置 V8 15.8.62.23-rusty、TypeScript 6.0.3） | GitHub release zip，校验 .sha256sum |
| zig | 0.17.1（zig c++ 内置 clang 22.1.8） | ziglang.org tarball，校验 index.json 的 sha256 |
| typescript（tsc） | 7.1.2 | npm 精确版本 |
| esbuild | 0.28.2 | npm 精确版本 |
| @swc/core / @swc/cli | 1.16.32 / 0.8.2 | npm 精确版本 |
| tsx | 4.23.16 | npm 精确版本 |
| @babel/core / @babel/cli / @babel/preset-typescript | 8.1.9 / 8.1.8 / 8.1.8 | npm 精确版本 |
| gcc / g++ | 15.2.0 | apt |
| clang / clang++ | 21.1.8 | apt |
| tcc | 0.9.27 | apt |

apt 另装 `make`、`libc6-dev`、`libatomic1`、`ca-certificates`、`curl`、`xz-utils`、`unzip`。全部工具在 `/opt/toolchains`，`PATH` 含 `/opt/toolchains/bin` 与 `/opt/toolchains/js/node_modules/.bin`。另把 `selfprint` CLI 装在 `/opt/selfprint` 并 symlink 为 `/opt/toolchains/bin/selfprint`。

版本固定值与校验值见 `env/toolchain.env`，安装脚本见 `env/provision.sh`。

## 探针

- `selfprint.ts`（1357 B）：含 type/interface、异构 enum、namespace、参数属性（`constructor(public readonly label…)`）、泛型 + `satisfies`、箭头函数；打印运行结果与 5 个 `toString()` 片段。
- `selfprint-strip.ts`（906 B）：同样思路但只用可擦除语法，让 strip-only 的 Node 原生也能运行。
- `cpp/pretty.cpp`（404 B）：打印 `std::source_location::current().function_name()` 与 `typeid(Meter).name()`，由 g++ / clang++ / zig c++ 编译运行。
- `run-probes.mjs`：把探针依次交给 11 条管线（`bun run`、`bun build` 与 `--minify`、`deno run`、`node` 原生、`tsx`、`tsc`、`esbuild` 与 `--minify`、`swc`、`babel`），比较 stdout 的 SHA-256，保存编译产物，写 JSON 报告。
- `run-cpp.mjs`：三条 C++ 编译器管线，比较 stdout 与二进制尺寸。
- `cli/selfprint.mjs`：通用 CLI（见下节）；`cli/test/fixtures/quine.js` 是实验目录里第一个真正的 quine（80 B），用来验证 `quine` 模式；`selfprint.ts` / `selfprint-strip.ts` 本身只是自画像探针，不是 quine。

## 构建与运行

```powershell
# 直连 Docker Hub
wslc build -f experiments/toolchain-variants/Dockerfile -t toolchain-variants:local .

# 本机实测用镜像源 pin（与默认基础镜像同 digest）
wslc build -f experiments/toolchain-variants/Dockerfile `
  --build-arg BASE_IMAGE=docker.m.daocloud.io/library/ubuntu:26.04@sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd `
  -t toolchain-variants:local --progress plain .
```

```powershell
wslc run --rm toolchain-variants:local                              # 默认跑 JS/TS 探针并打印摘要
wslc run --rm toolchain-variants:local node experiments/toolchain-variants/probes/run-cpp.mjs

# 挂载仓库热运行，并把报告 / 编译产物写回宿主
wslc run --rm -v "D:\exp\quine-relay:/work" toolchain-variants:local `
  node experiments/toolchain-variants/probes/run-probes.mjs `
  --out /work/experiments/toolchain-variants/results/report.json
```

Docker 等价命令把 `wslc` 换成 `docker` 即可。`wslc build` 不读取 `Dockerfile.dockerignore`，Dockerfile 只 COPY 必要路径；Windows 工作区若被 `core.autocrlf` 写成 CRLF，构建时统一 `sed` 成 LF，目录内 `.gitattributes` 固定 LF。

## CLI：`selfprint`

零依赖 Node 脚本，入口 `cli/selfprint.mjs`（Node >= 18），镜像内已装到 `/opt/selfprint/selfprint.mjs` 并 symlink 为 PATH 上的 `selfprint`。可对任意单文件 TS/JS 运行，而不是只跑固定探针。

```text
selfprint portrait <file>                       每工具链的 toString 输出、编译产物、等价分组与 diff
selfprint check <file> --expect <ids|all>       要求指定管线可用且 stdout 字节一致（不一致退出 1）
selfprint quine <file> [--require <ids|all>]    逐工具链判定 stdout == 源文件字节
selfprint list                                  列出 11 条管线在当前环境的可用性
```

常用选项：`--only <ids>`、`--base <id>`、`--diff-lines <n>`（0 关闭 diff）、`--ignore-trailing-newline`、`--json`、`--save-artifacts <dir>`、`--keep-temp`、`--image <name>`、`--runtime <auto|wslc|docker>`。退出码：0 成功/通过，1 不一致或失败，2 用法/输入错误。

```powershell
# 镜像内运行（挂载仓库到 /in；也可用 -v "$PWD:/in" 挂任何项目目录）
wslc run --rm -v "D:\exp\quine-relay:/in" toolchain-variants:local `
  selfprint portrait /in/experiments/toolchain-variants/probes/selfprint.ts

# 宿主上运行 + --image：自动选 wslc / docker，把当前目录挂到 /in
node experiments\toolchain-variants\cli\selfprint.mjs `
  quine experiments\toolchain-variants\cli\test\fixtures\quine.js --image toolchain-variants:local

node experiments\toolchain-variants\cli\selfprint.mjs `
  check app.ts --expect bun-run,node-native --json --image toolchain-variants:local
```

- 不带 `--image` 时直接在宿主执行，缺失的工具链标记为 `missing` 并跳过（`portrait` 只要有一条管线成功即退出 0）；`check` 与 `quine --require` 要求列出的管线必须可用且通过。
- `--image` 要求输入文件在当前目录之内（挂载为 `/in`）；`--save-artifacts` 的目标目录同时挂载为 `/out`。
- 只支持单文件 `.ts/.mts/.cts/.js/.mjs/.cjs`（不支持 JSX 与本地 import）；`tsc-node` 会真正做类型检查，其余只转译；`node-native` 是 strip-only。宿主上启用 Babel 时可用 `SELFPRINT_BABEL_PRESET` 指定 `@babel/preset-typescript` 路径（镜像内自动发现）。
- 冒烟测试：`node experiments/toolchain-variants/cli/test/smoke.mjs`（宿主 14/14 通过；镜像内挂载仓库运行同一脚本 21/21 通过）。

## 实测结果（2026-12-21，linux/amd64 容器，wslc 3.1.0.0 / Windows x64）

完整报告在 `results/report.json`、`results/report-cpp.json`，编译产物在 `results/artifacts/`。下表 stdout SHA-256 均为前 12 位。

### selfprint.ts（sha256 6733f42a2bd1）

| 管线 | 结果 | stdout | stdout sha256 | 编译产物 |
| --- | --- | --- | --- | --- |
| `bun run`（原生 TS） | ok | 468 B | `d07e4c11bbe1` | — |
| `bun build --target=node` | ok | 468 B | `d07e4c11bbe1` | 1018 B `abcf540ea8a1` |
| `bun build --target=node --minify` | ok | 343 B | `ac742d6b7e13` | 641 B `52a8f3c5be20` |
| `deno run`（原生 TS） | ok | 465 B | `1889e6d935fe` | — |
| `node`（原生 strip-only） | error | 0 B | — | — |
| `tsx` | ok | 410 B | `ab5f8a557c84` | — |
| `tsc --target es2022` → node | ok | 510 B | `cbe45cf2a283` | 1108 B `c06f5f30bde6` |
| `esbuild --target=es2022` → node | ok | 468 B | `e808c2b29d22` | 1054 B `b2dd849024e2` |
| `esbuild --minify` → node | ok | 341 B | `6e168a88e747` | 638 B `3e6c6ef62403` |
| `swc`（.swcrc, es2022）→ node | ok | 503 B | `ff8866855de2` | 1445 B `eedab9d21a02` |
| `babel preset-typescript` → node | ok | 457 B | `0e9f7f3d442d` | 1270 B `c38cae532978` |

- **10 条成功管线得到 9 组输出**。唯一相同的是 `bun run` 与 `bun build --target=node`：Bun 1.5.0 运行时里 `Function.prototype.toString()` 看到的就是 `bun build` 输出的那份 2 空格缩进、类型已擦除的 JS（类字段顺序、函数体排版逐字节一致）——运行时与打包器的字符串化视图是同一个。`bun build` 产物里 enum / namespace 以降级的箭头 IIFE 形式出现（见 `results/artifacts/selfprint/bun-build-node/bun-build-node.mjs`），但这部分不体现在运行时 stdout 中。
- **Node 26.15.1 原生直接失败**：`SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript enum is not supported in strip-only mode`；`--experimental-transform-types` 已不存在（`node: bad option`）。
- Deno 2.9.9 基本保留原 TS 的行结构，仅 `constructor(label, start = 0){` 丢空格与 `(x)=>x + 1`，与 Bun 只差这两处（465 B vs 468 B）。
- tsc 7.1.2 是 4 空格缩进并保留 `(this.#n += by)` 括号；swc 1.16.32 也是 4 空格但 `constructor(…){` 无空格、`(x)=>x + 1`；esbuild 0.28.2 把类字段挪到 constructor 之后；Babel 8 不生成参数属性对应的类字段声明（`class Counter { #n; … }`）且箭头去括号 `x => x + 1`；tsx 4.23.16 压成一行并插入 `static{__name(this,"Counter")}`；两个 `--minify` 管线各自成组（Bun 343 B / esbuild 341 B）。
- 运行时结果 `mode=…`、`wrap=…`、`run=…` 在所有成功管线上相同，差异只来自源码文本表示。

### selfprint-strip.ts（sha256 688edbe4217b）

| 管线 | 结果 | stdout | stdout sha256 |
| --- | --- | --- | --- |
| `bun run` | ok | 222 B | `8c3bb7f5b7dc` |
| `bun build --target=node` | ok | 222 B | `8c3bb7f5b7dc` |
| `bun build --minify` | ok | 167 B | `d8382da007bf` |
| `deno run` | ok | 220 B | `142da6bc3108` |
| `node`（原生 strip-only） | ok | 298 B | `b187e6b24ca0` |
| `tsx` | ok | 198 B | `e8661297f07d` |
| `tsc` → node | ok | 226 B | `80fe212c26b7` |
| `esbuild` → node | ok | 222 B | `8c3bb7f5b7dc` |
| `esbuild --minify` → node | ok | 167 B | `d8382da007bf` |
| `swc` → node | ok | 224 B | `c129f2a1c887` |
| `babel` → node | ok | 222 B | `8c3bb7f5b7dc` |

- 11 条管线全部成功，得到 7 组输出：`bun run` / `bun build` / `esbuild` / `babel` 的 pretty 输出完全相同；两个 `--minify` 输出相同（但产物字节不同：333 B vs 339 B）；Deno、tsx、tsc、swc、Node 原生各成一组。
- **Node strip-only 会把类型注解替换成等量空格来保住列位**：`function distance2D(p       , scale         = 1)         {`（298 B），是所有工具链中唯一的形态。
- tsc 会做类型检查：首轮探针因 `satisfies Point` 的多余属性 `kind` 报 `TS2353` 失败，改成类型正确的探针后才进入对比；其他转译器只转译不检查。

### cpp/pretty.cpp（sha256 2733b1d14cbd）

| 管线 | 结果 | stdout | stdout sha256 | 二进制 |
| --- | --- | --- | --- | --- |
| `g++ -std=c++20` | ok | 121 B | `be193f021d0c` | 30544 B |
| `clang++ -std=c++20` | ok | 57 B | `2cb8a46620e8` | 25424 B |
| `zig c++ -std=c++20` | ok | 57 B | `2cb8a46620e8` | 6396936 B（默认调试信息） |

- g++ 的 `std::source_location::function_name()` 为 `constexpr std::string_view signature() [with T = Meter; std::string_view = std::basic_string_view<char>]`；clang++ 与 zig c++ 都是 `std::string_view signature() [T = Meter]`。
- `typeid(Meter).name()` 三者都是 `5Meter`（Itanium ABI），说明 `typeid().name()` 不适合做区分主线，实现定义的签名文本可以。

### CLI 的 quine 判定：`cli/test/fixtures/quine.js`（80 B，sha256 40a257d28957）

`selfprint.ts` / `selfprint-strip.ts` 是自画像探针，本身不是 quine；`cli/test/fixtures/quine.js` 是实验目录里第一个真正的 quine（单行、无类型语法、靠 `Function.prototype.toString()` 重建自身）：

```js
const f = () => `const f = ${f.toString()};console.log(f());`;console.log(f());
```

镜像内 `selfprint quine` 结果：**8/11 条管线逐字节重现源文件**（PASS），3 条把它改坏（FAIL）：

| 管线 | 结果 | 说明 |
| --- | --- | --- |
| `bun-run` / `bun-build-node` / `deno-run` / `node-native` / `tsx-run` / `tsc-node` / `esbuild-node` / `babel-node` | PASS 80 B | 保留单行源码原样，stdout 与源文件 sha256 相同（`40a257d28957`） |
| `bun-build-node-min` / `esbuild-node-min` | FAIL 78 B `d4301b71d37b` | `() =>` 压成 `()=>`，变量 `f` 被改名为 `o` |
| `swc-node` | FAIL 78 B `a31f120c9851` | 仅把 `() =>` 写成 `()=>`，变量名保留 |

另一个夹具 `quine-no-eol.js`（79 B，sha256 569d639ae8e8，结尾无换行）严格模式 0/11 通过（`console.log` 补了一个 LF）；加 `--ignore-trailing-newline` 后仍是同样的 8/11 通过。`portrait` / `check` 也已与报告对齐：`portrait selfprint.ts` 9 组等价输出、`check --expect bun-run,bun-build-node` PASS、`check --expect bun-run,deno-run` FAIL、strip 探针上 `check --expect bun-run,esbuild-node,babel-node` PASS。

## 备注

- 探针输出不含临时路径或时间戳；同一镜像重复运行 stdout SHA 稳定（默认运行与挂载运行均复核过）。C++ 二进制的字节哈希不保证跨构建复现（zig 默认带调试信息 / build-id），对比只看 stdout。
- 反作弊检查：对三个探针源文件检索 `bun|deno|node|swc|tsc|esbuild|babel|clang|gcc|__has_|__clang__|process.versions|navigator` 无命中；`npm ls esbuild` 显示 tsx 复用的就是 `esbuild@0.28.2`，`zig cc --version` 与 `bunx --version` 在镜像内均可运行。
- 版本均为 2026-12-21 的最新稳定版；镜像按 `env/toolchain.env` 固定版本并校验下载哈希。
- 基础镜像固定 `ubuntu:26.04@sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd`；`provision.sh` 按 `uname -m` 支持 x86_64 / aarch64，但本轮只在 linux/amd64（wslc）实测，arm64 未验证。
- 换注册表镜像源时用 `--build-arg BASE_IMAGE=…` 指向同 digest 镜像即可。
