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

download_packages() {
  sudo apt-get update
  sudo timeout --kill-after=10 "$1" apt-get install -y --no-install-recommends --download-only "${packages[@]}"
}

collect() {
  local version missing
  version="$(playwright_version)"
  sudo timeout --kill-after=10 120 apt-get update || true
  missing="$(cd "$RUNNER_TEMP" && npx --yes "playwright-core@$version" install-deps --dry-run chromium webkit || true)"
  mapfile -t packages < <(sed -n 's/^  \([a-z0-9][a-z0-9.+-]*\)$/\1/p' <<< "$missing")
  echo "${#packages[@]} packages to download"
  test "${#packages[@]}" -gt 0
  if ! download_packages 180; then
    echo 'The default Ubuntu mirror is too slow: the main archive takes over.'
    sudo sed -i 's|http://azure.archive.ubuntu.com|http://archive.ubuntu.com|g' /etc/apt/apt-mirrors.txt /etc/apt/sources.list.d/ubuntu.sources
    download_packages 420
  fi
  mkdir -p "$packages_dir"
  cp "$archives"/*.deb "$packages_dir/"
  du -sh "$packages_dir"
}

case "$1" in
  find)
    name="$(artifact_name)"
    run="$(shared_run "$name")"
    printf 'name=%s\nrun=%s\n' "$name" "$run" | tee -a "$GITHUB_OUTPUT"
    ;;
  collect) collect ;;
  restore)
    gh run download "$PACKAGES_RUN" --repo "$GITHUB_REPOSITORY" -n "$PACKAGES_NAME" -D "$packages_dir"
    sudo cp "$packages_dir"/*.deb "$archives/"
    ;;
esac
