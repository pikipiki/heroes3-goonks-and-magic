#!/usr/bin/env bash
set -euo pipefail
engine="$PWD/work/vcmi-wasm"
folder="$GOONK_MATCH_SERVER_FOLDER"
installed="$folder/install"
packages=(
  clang cmake lld ninja-build
  libboost-date-time-dev libboost-filesystem-dev libboost-locale-dev
  libboost-program-options-dev libminizip-dev libtbb-dev zlib1g-dev
)

if ! dpkg -s "${packages[@]}" >/dev/null 2>&1; then
  sudo apt-get update -qq
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends "${packages[@]}"
fi
if [ ! -x "$installed/bin/vcmiserver" ]; then
  cmake -S "$engine" -B "$folder/build" -G Ninja \
    -DCMAKE_BUILD_TYPE=Release -DCMAKE_INSTALL_PREFIX="$installed" \
    -DCMAKE_C_COMPILER=clang -DCMAKE_CXX_COMPILER=clang++ \
    -DCMAKE_EXE_LINKER_FLAGS=-fuse-ld=lld \
    -DENABLE_STATIC_LIBS=ON -DENABLE_SERVER=ON \
    -DENABLE_HTML5_BUILD=OFF -DENABLE_CLIENT=OFF -DENABLE_LAUNCHER=OFF \
    -DENABLE_EDITOR=OFF -DENABLE_TEST=OFF -DENABLE_GITVERSION=OFF \
    -DENABLE_LOBBY=OFF
  cmake --build "$folder/build" --target vcmiserver
  cmake --install "$folder/build" --strip
  rm -rf "$folder/build"
fi
