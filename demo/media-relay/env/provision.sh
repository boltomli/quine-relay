#!/bin/sh
# Media Relay — provision the 8-hop tool set inside a Linux container or VM.
# Run from the repository root (the script also cd's there itself):
#   sh demo/media-relay/env/provision.sh            # apt packages + vendor builds
#   sh demo/media-relay/env/provision.sh --no-apt   # vendor builds only (apt layer already done)
set -eu

cd "$(dirname "$0")/../../.."
ROOT=$(pwd)
export DEBIAN_FRONTEND=noninteractive

if [ "${1:-}" != "--no-apt" ]; then
  apt-get update
  xargs -r apt-get install -y --no-install-recommends < demo/media-relay/env/packages.txt
  rm -rf /var/lib/apt/lists/*
fi

# npiet + Vlt.exe come from the archives already in vendor/.
# vendor/Makefile names these targets by their absolute path ($(LOCAL)/bin/...).
make -C "$ROOT/vendor" "$ROOT/vendor/local/bin/npiet" "$ROOT/vendor/local/bin/Vlt.exe"
rm -rf "$ROOT/vendor/npiet-1.3e"

echo "provisioned: $(vendor/local/bin/npiet 2>&1 | head -1 || true)"
