#!/usr/bin/env bash
set -euo pipefail
archives=/var/cache/apt/archives
packages_dir="$RUNNER_TEMP/browser-packages"

playwright_version() {
  jq -er '.dependencies["playwright-core"] // .devDependencies["playwright-core"]' package.json
}

artifact_name() {
  local version
  version="$(playwright_version)"
  printf 'browser-packages-%s-%s-%s\n' "${ImageOS:-linux}" "$version" "$(date -u +%Gw%V)"
}

shared_run() {
  gh api "repos/$GITHUB_REPOSITORY/actions/artifacts?name=$1&per_page=20" --jq '
    [.artifacts[] | select(.expired | not)
      | select(.workflow_run.head_repository_id == .workflow_run.repository_id)
      | .workflow_run.id][0] // empty'
}

use_main_archive() {
  echo 'The default Ubuntu mirror is too slow: the main archive takes over.'
  echo 'http://archive.ubuntu.com/ubuntu/' | sudo tee /etc/apt/apt-mirrors.txt
}

refresh_index() {
  sudo timeout --kill-after=10 60 apt-get update && return
  use_main_archive
  sudo timeout --kill-after=10 180 apt-get update
}

download_packages() {
  sudo timeout --kill-after=10 "$1" apt-get install -y --no-install-recommends --download-only "${packages[@]}"
}

missing_packages() {
  test -f node_modules/playwright-core/cli.js
  node node_modules/playwright-core/cli.js install-deps --dry-run chromium webkit || true
}

collect() {
  local missing
  refresh_index
  missing="$(missing_packages)"
  mapfile -t packages < <(sed -n 's/^  \([a-z0-9][a-z0-9.+-]*\)$/\1/p' <<< "$missing")
  echo "${#packages[@]} packages to download"
  test "${#packages[@]}" -gt 0
  if ! download_packages 60; then
    use_main_archive
    sudo timeout --kill-after=10 180 apt-get update
    download_packages 420
  fi
  mkdir -p "$packages_dir"
  cp "$archives"/*.deb "$packages_dir/"
  du -sh "$packages_dir"
}

keep_signed_packages() {
  local signed package name digest kept=0
  signed="$RUNNER_TEMP/signed-packages.txt"
  apt-cache dumpavail | awk '/^Package: /{name = $2} /^SHA256: /{print $2, name}' > "$signed"
  test -s "$signed"
  for package in "$packages_dir"/*.deb; do
    name="$(basename "$package")"
    digest="$(sha256sum "$package" | cut -d' ' -f1)"
    if grep -qxF "$digest ${name%%_*}" "$signed"; then
      sudo cp "$package" "$archives/"
      kept=$((kept + 1))
    else
      echo "Removed $name: its checksum is not in the signed Ubuntu index."
      rm "$package"
    fi
  done
  echo "$kept shared packages match the signed Ubuntu index"
  test "$kept" -gt 0
}

restore() {
  local command=(gh run download "$PACKAGES_RUN" --repo "$GITHUB_REPOSITORY" -n "$PACKAGES_NAME" -D "$packages_dir")
  if ! timeout --kill-after=5 75 "${command[@]}"; then
    echo 'Retrying the shared browser packages download.' >&2
    timeout --kill-after=5 75 "${command[@]}"
  fi
  refresh_index
  keep_signed_packages
}

prepare() {
  PACKAGES_NAME="$(artifact_name)"
  PACKAGES_RUN="$(shared_run "$PACKAGES_NAME" || true)"
  printf 'name=%s\n' "$PACKAGES_NAME" >> "$GITHUB_OUTPUT"
  if [ -n "$PACKAGES_RUN" ] && (restore); then return; fi
  rm -rf "$packages_dir"
  collect
  printf 'collected=true\n' >> "$GITHUB_OUTPUT"
}

case "$1" in
  find)
    name="$(artifact_name)"
    run="$(shared_run "$name")"
    printf 'name=%s\nrun=%s\n' "$name" "$run" | tee -a "$GITHUB_OUTPUT"
    ;;
  collect | restore | prepare) "$1" ;;
esac
