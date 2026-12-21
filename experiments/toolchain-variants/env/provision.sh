#!/bin/sh
# Provision the toolchain-variants experiment image (linux/amd64 or linux/arm64).
set -eu

. /opt/toolchains/env/toolchain.env
TOOLS=/opt/toolchains
BIN=$TOOLS/bin
mkdir -p "$BIN" "$TOOLS/node" "$TOOLS/bun" "$TOOLS/deno" "$TOOLS/zig" "$TOOLS/js"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

case "$(uname -m)" in
  x86_64|amd64)
    NODE_ARCH=x64; BUN_ARCH=x64; DENO_ARCH=x86_64; ZIG_ARCH=x86_64; ZIG_SHA=$ZIG_SHA256_X64 ;;
  aarch64|arm64)
    NODE_ARCH=arm64; BUN_ARCH=aarch64; DENO_ARCH=aarch64; ZIG_ARCH=aarch64; ZIG_SHA=$ZIG_SHA256_ARM64 ;;
  *) echo "unsupported architecture: $(uname -m)" >&2; exit 1 ;;
esac

# Node.js LTS (tarball; includes npm/npx).
NODE_TAR="node-${NODE_VERSION}-linux-${NODE_ARCH}.tar.xz"
curl -fsSL -o "$TMP/$NODE_TAR" "https://nodejs.org/dist/${NODE_VERSION}/${NODE_TAR}"
curl -fsSL -o "$TMP/node-SHASUMS256.txt" "https://nodejs.org/dist/${NODE_VERSION}/SHASUMS256.txt"
(cd "$TMP" && grep -F "  ${NODE_TAR}" node-SHASUMS256.txt | sha256sum -c -)
tar -xJf "$TMP/$NODE_TAR" -C "$TOOLS/node" --strip-components=1
ln -sf "$TOOLS/node/bin/node" "$BIN/node"
ln -sf "$TOOLS/node/bin/npm" "$BIN/npm"
ln -sf "$TOOLS/node/bin/npx" "$BIN/npx"

# Bun (official Linux zip; verify against release SHASUMS256.txt).
BUN_ZIP="bun-linux-${BUN_ARCH}.zip"
curl -fsSL -o "$TMP/$BUN_ZIP" "https://github.com/oven-sh/bun/releases/download/${BUN_VERSION}/${BUN_ZIP}"
curl -fsSL -o "$TMP/bun-SHASUMS256.txt" "https://github.com/oven-sh/bun/releases/download/${BUN_VERSION}/SHASUMS256.txt"
(cd "$TMP" && grep -F "  ${BUN_ZIP}" bun-SHASUMS256.txt | sha256sum -c -)
unzip -q -o "$TMP/$BUN_ZIP" -d "$TMP/bun"
BUN_BIN=$(find "$TMP/bun" -type f -name bun | head -1)
install -m 0755 "$BUN_BIN" "$BIN/bun"
printf '#!/bin/sh\nexec /opt/toolchains/bin/bun x "$@"\n' > "$BIN/bunx"
chmod 0755 "$BIN/bunx"

# Deno (official Linux zip + .sha256sum asset).
DENO_ZIP="deno-${DENO_ARCH}-unknown-linux-gnu.zip"
curl -fsSL -o "$TMP/$DENO_ZIP" "https://github.com/denoland/deno/releases/download/${DENO_VERSION}/${DENO_ZIP}"
curl -fsSL -o "$TMP/${DENO_ZIP}.sha256sum" "https://github.com/denoland/deno/releases/download/${DENO_VERSION}/${DENO_ZIP}.sha256sum"
(cd "$TMP" && sha256sum -c "${DENO_ZIP}.sha256sum")
unzip -q -o "$TMP/$DENO_ZIP" -d "$TMP/deno"
DENO_BIN=$(find "$TMP/deno" -type f -name deno | head -1)
install -m 0755 "$DENO_BIN" "$BIN/deno"

# Zig (official tarball, sha256 from ziglang.org/download/index.json).
ZIG_TAR="zig-${ZIG_ARCH}-linux-${ZIG_VERSION}.tar.xz"
curl -fsSL -o "$TMP/$ZIG_TAR" "https://ziglang.org/download/${ZIG_VERSION}/${ZIG_TAR}"
echo "${ZIG_SHA}  $TMP/$ZIG_TAR" | sha256sum -c -
tar -xJf "$TMP/$ZIG_TAR" -C "$TOOLS/zig" --strip-components=1
ln -sf "$TOOLS/zig/zig" "$BIN/zig"

# JS/TS compilers + runtime loaders via Node's npm, exact versions.
export PATH="$BIN:$PATH"
cat > "$TOOLS/js/package.json" <<EOF
{
  "name": "toolchain-variants-js-tools",
  "private": true,
  "dependencies": {
    "typescript": "${TS_VERSION}",
    "esbuild": "${ESBUILD_VERSION}",
    "@swc/core": "${SWC_CORE_VERSION}",
    "@swc/cli": "${SWC_CLI_VERSION}",
    "tsx": "${TSX_VERSION}",
    "@babel/core": "${BABEL_CORE_VERSION}",
    "@babel/cli": "${BABEL_CLI_VERSION}",
    "@babel/preset-typescript": "${BABEL_PRESET_TS_VERSION}"
  }
}
EOF
cd "$TOOLS/js"
npm install --omit=dev --no-audit --no-fund
rm -rf /root/.npm

echo "--- provisioned toolchain-variants ---"
node --version
npm --version
bun --version
deno --version | head -1
zig version
gcc --version | head -1
clang --version | head -1
tcc -v 2>&1 | head -1 || true
tsc --version
esbuild --version
swc --version 2>&1 | head -1 || true
tsx --version
babel --version
