#!/usr/bin/env bash
set -euo pipefail
EMSDK_VERSION=4.0.23
repo=$(cd "$(dirname "$0")/../.." && pwd)
toolchain="$repo/work/toolchain"
emsdk="$toolchain/emsdk"
mkdir -p "$toolchain"
if [ ! -d "$emsdk/.git" ]; then
  git clone --filter=blob:none https://github.com/emscripten-core/emsdk.git "$emsdk"
fi
cd "$emsdk"
./emsdk install "$EMSDK_VERSION"
./emsdk activate --embedded "$EMSDK_VERSION"
source "$emsdk/emsdk_env.sh" >/dev/null
emcc --version | head -1
fix="$repo/scripts/wasm-native/emscripten-proxy-signal.patch"
system="$emsdk/upstream/emscripten"
if ! patch -d "$system" -p1 -R -f -s --dry-run <"$fix" >/dev/null 2>&1; then
  patch -d "$system" -p1 -f <"$fix"
fi
embuilder build libc-mt --force
