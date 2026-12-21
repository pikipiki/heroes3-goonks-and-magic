#!/usr/bin/env bash
set -euo pipefail

usage() {
  echo 'Usage: tests/quality/ci-linux.sh [--ref <commit>] [--platform linux/amd64] -- <command...>' >&2
  exit 2
}

reference=''
platform=''
while [ $# -gt 0 ]; do
  case "$1" in
    --ref) reference="$2"; shift 2 ;;
    --platform) platform="--platform=$2"; shift 2 ;;
    --) shift; break ;;
    *) usage ;;
  esac
done
[ $# -gt 0 ] || usage

root="$(git rev-parse --show-toplevel)"
cd "$root"
version="$(node -p "require('./package.json').devDependencies['playwright-core']")"
image="mcr.microsoft.com/playwright:v${version}-noble"
inputs="$(mktemp -d)"
output="${TMPDIR:-/tmp}/goonk-ci-linux"
mkdir -p "$output"
trap 'rm -rf "$inputs"' EXIT

git ls-files -co --exclude-standard -z | COPYFILE_DISABLE=1 tar --null -T - -cf "$inputs/source.tar"
if [ -n "$reference" ]; then
  git archive --format=tar -o "$inputs/reference.tar" "$reference"
fi

echo "Image ${image}; outputs in ${output} (/out in the container)."
docker run --rm $platform --ipc=host -v "$inputs:/in:ro" -v "$output:/out" \
  "$image" bash -euo pipefail -c '
    npm install --global pnpm@12.3.4
    install() {
      mkdir -p "$1" && tar -xf "$2" -C "$1" 2>/dev/null
      (cd "$1"
        if [ -f pnpm-lock.yaml ]; then
          pnpm install --frozen-lockfile --ignore-scripts >/dev/null
          pnpm --dir tests/quality install --frozen-lockfile --ignore-scripts >/dev/null
          pnpm run build:ui >/dev/null
        else
          npm ci --ignore-scripts --no-audit --no-fund >/dev/null
          npm ci --prefix tests/quality --ignore-scripts --no-audit --no-fund >/dev/null
          npm run build:ui >/dev/null
        fi)
    }
    install /src /in/source.tar
    if [ -f /in/reference.tar ]; then install /ref /in/reference.tar; fi
    cd /src && exec "$@"
  ' ci-linux "$@"
