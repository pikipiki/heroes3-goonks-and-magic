#!/usr/bin/env bash
set -euo pipefail
repo=$(cd "$(dirname "$0")/../.." && pwd)
source "$repo/work/toolchain/emsdk/emsdk_env.sh" >/dev/null 2>&1
if ! patch -d "$EMSDK/upstream/emscripten" -p1 -R -f -s --dry-run <"$repo/scripts/wasm-native/emscripten-proxy-signal.patch" >/dev/null 2>&1; then
  echo "Emscripten can freeze the page after a file read: run scripts/wasm-native/setup.sh first" >&2
  exit 1
fi
build="${VCMI_WASM_BUILD_DIR:-$repo/work/vcmi-wasm/emscripten}"
jobs="${VCMI_WASM_JOBS:-4}"
targets=("$@")
[ ${#targets[@]} -eq 0 ] && targets=(boost-lib tbb-lib minizip-ng-lib squish-lib html5)
export EMCC_CORES="$jobs" VCMI_WASM_JOBS="$jobs"
mkdir -p "$build"
cd "$build"
build=$(pwd -P)
if [ ! -f build.ninja ]; then
  emcmake cmake -GNinja -DCMAKE_BUILD_TYPE=MinSizeRel "$repo/work/vcmi-wasm"
fi
ports=(zlib freetype harfbuzz sdl2 sdl2_ttf sdl2_image sdl2_image:formats=bmp sdl2_mixer)
embuilder build "${ports[@]}"
embuilder build sdl2-mt harfbuzz-mt sdl2_ttf-mt
export EMCC_CFLAGS="${EMCC_CFLAGS:+$EMCC_CFLAGS }\"-ffile-prefix-map=$repo=.\" \"-ffile-prefix-map=$build=.\""
free_percent() {
  if [ -r /proc/meminfo ]; then
    awk '
      /^MemTotal:/ { total = $2 }
      /^MemAvailable:/ { available = $2 }
      END {
        if (total <= 0 || available == "") exit 1
        print int(100 * available / total)
      }
    ' /proc/meminfo
  elif command -v memory_pressure >/dev/null 2>&1; then
    LC_ALL=C memory_pressure | awk -F': ' '/free percentage/{gsub("%","",$2);print $2}'
  else
    return 1
  fi
}
run_ninja() {
  ninja -j"$1" "${targets[@]}" &
  local pid=$!
  local available
  while kill -0 "$pid" 2>/dev/null; do
    sleep 5
    if available=$(free_percent) && [[ $available =~ ^[0-9]+$ ]] && [ "$available" -lt "${VCMI_WASM_MIN_FREE:-15}" ]; then
      echo "Memory pressure: stopping ninja -j$1" >&2
      pkill -INT -P "$pid" 2>/dev/null || true
      kill -INT "$pid" 2>/dev/null || true
      wait "$pid" 2>/dev/null || true
      return 75
    fi
  done
  wait "$pid"
}
status=0
run_ninja "$jobs" || status=$?
if [ "$status" -eq 75 ] && [ "$jobs" -gt 2 ]; then
  export EMCC_CORES=2 VCMI_WASM_JOBS=2
  status=0
  run_ninja 2 || status=$?
fi
minizip_cache="$build/minizip-ng/src/minizip-ng-lib/CMakeCache.txt"
if [ "$status" -eq 0 ] && [ -f "$minizip_cache" ] && ! grep -q '^MZ_ZLIB:BOOL=ON' "$minizip_cache"; then
  echo "minizip-ng was configured without zlib: remove $build/minizip-ng and rebuild" >&2
  exit 1
fi
exit "$status"
