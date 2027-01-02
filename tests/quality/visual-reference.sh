#!/usr/bin/env bash
set -euo pipefail
if [ "${1:-}" = --compare ]; then
  shift
  script="$1"
  comparator="${script##*/}"
  reference="$2"
  shift 2
  repository="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
  workspace="$(mktemp -d "${TMPDIR:-/tmp}/goonk-visual.XXXXXXXX")"
  trap 'rm -rf -- "$workspace"' EXIT

  project_web() {
    local source="$1" destination="$2" generated="$1/generated/web"
    mkdir -p "$destination"
    cp -R "$source/web" "$destination/web"
    if [ ! -d "$generated" ]; then return; fi

    find "$generated" -type f -name '*.mjs' -print0 | while IFS= read -r -d '' module; do
      relative="${module#"$generated/"}"
      target="$destination/web/$relative"
      if [ -e "$target" ] || [ -L "$target" ]; then continue; fi
      mkdir -p "$(dirname "$target")"
      cp "$module" "$target"
    done
  }

  entry="$repository/$script"
  if [ -d "$repository/generated/web" ] && [ "$comparator" != compare-temporary-boot.mjs ]; then
    candidate="$workspace/candidate"
    project_web "$repository" "$candidate"
    ln -s "$repository/package.json" "$repository/node_modules" "$repository/work" "$candidate/"
    mkdir -p "$candidate/tests/quality"
    for dependency in "$repository"/tests/quality/*; do
      if [ "$dependency" != "$entry" ]; then ln -s "$dependency" "$candidate/tests/quality/"; fi
    done
    cp "$entry" "$candidate/tests/quality/"
    entry="$candidate/tests/quality/$comparator"
  fi

  if [ -d "$reference/generated/web" ]; then
    project_web "$reference" "$workspace/reference"
    reference="$workspace/reference"
  fi

  node "$entry" "$reference" "$@"
  exit
fi
reference_dir="$RUNNER_TEMP/goonk-visual-reference"
bundle="${GOONK_SHARED_VISUAL_REFERENCE_ARTIFACT:-$RUNNER_TEMP/goonk-visual-reference-artifact}"

retry_bounded() {
  if timeout --kill-after=5s 175s "$@"; then return; fi
  printf 'Retrying %s after failure or timeout\n' "$1" >&2
  timeout --kill-after=5s 175s "$@"
}

if [ "${1:-}" = --restore ]; then
  read -r reference_run reference_sha < "$bundle/revision"
  visual_changes="$(cat "$bundle/changes")"
  local_reference=false
  if GIT_NO_LAZY_FETCH=1 git cat-file -e "$reference_sha^{commit}" 2>/dev/null; then
    local_reference=true
  fi
  git index-pack --stdin < "$bundle/reference.gitpack" >/dev/null
  GIT_NO_LAZY_FETCH=1 git cat-file -e "$reference_sha^{commit}"
  if [ "$local_reference" = false ]; then
    printf '%s\n' "$reference_sha" >> "$(git rev-parse --git-path shallow)"
  fi
  mkdir -p "$reference_dir"
  tar -xf "$bundle/reference.tar" -C "$reference_dir"
  {
    printf 'VISUAL_REFERENCE_RUN=%s\n' "$reference_run"
    printf 'VISUAL_REFERENCE_SHA=%s\n' "$reference_sha"
    printf 'GOONK_VISUAL_REFERENCE_SHA=%s\n' "$reference_sha"
    printf 'GOONK_VISUAL_REFERENCE=%s\n' "$reference_dir"
    printf 'GOONK_VISUAL_CHANGES=%s\n' "$visual_changes"
  } >> "$GITHUB_ENV"
  printf 'Visual reference: %s\n' "$reference_sha"
  printf 'Declared visual changes: %s\n' "${visual_changes:-none}"
  exit
fi

deployed="$(gh run list --repo "$GITHUB_REPOSITORY" --workflow pages.yml --branch main --status success --limit 1 --json databaseId,headSha --jq '.[0] | "\(.databaseId) \(.headSha)"')"
read -r reference_run reference_sha <<< "$deployed"
test -n "$reference_sha"
printf 'Reference %s from run %s\n' "$reference_sha" "$reference_run"
visual_changes="$(gh api "repos/$GITHUB_REPOSITORY/compare/$reference_sha...$GITHUB_SHA" --jq '.commits[].commit.message' |
  { grep -iE '^visual-change:[[:space:]]*[a-z0-9-]+([[:space:]]*,[[:space:]]*[a-z0-9-]+)*[[:space:]]*$' || true; } |
  sed -E 's/^[^:]*:[[:space:]]*//' | tr ',\n' '  ' | xargs)"
if printf '%s\n' $visual_changes | grep -qx all; then
  echo 'Visual-change: all is no longer accepted.' >&2
  exit 1
fi

origin="$(git remote get-url origin)"
retry_bounded bash -euo pipefail -c '
  origin="$1" reference_dir="$2" reference_sha="$3"
  rm -rf -- "$reference_dir"
  git init -q "$reference_dir"
  cd "$reference_dir"
  git remote add origin "$origin"
  git config remote.origin.promisor true
  git config remote.origin.partialclonefilter blob:none
  git sparse-checkout set --no-cone \
    /src/ /web/ /generated/web/ /tests/quality/ /scripts/build-ui.mjs \
    /scripts/build-ui-cli.mts /scripts/build-ui.mts /scripts/build-ui-output.d.mts \
    /package.json /package-lock.json /pnpm-lock.yaml /pnpm-workspace.yaml
  git fetch --no-tags --depth=1 --filter=blob:none origin "$reference_sha"
  git checkout --detach "$reference_sha"
' prepare-reference "$origin" "$reference_dir" "$reference_sha"

retry_bounded bash -euo pipefail -c '
  cd "$1"
  if [ -f pnpm-lock.yaml ]; then
    pnpm install --frozen-lockfile --ignore-scripts
    pnpm run build:ui
  else
    npm ci --ignore-scripts
    npm run build:ui
  fi
' build-reference "$reference_dir"

if [ "${1:-}" = --prepare-web-only ]; then
  {
    printf 'VISUAL_REFERENCE_RUN=%s\n' "$reference_run"
    printf 'VISUAL_REFERENCE_SHA=%s\n' "$reference_sha"
    printf 'GOONK_VISUAL_REFERENCE_SHA=%s\n' "$reference_sha"
    printf 'GOONK_VISUAL_REFERENCE=%s\n' "$reference_dir"
    printf 'GOONK_VISUAL_CHANGES=%s\n' "$visual_changes"
  } > "${GOONK_VISUAL_ENV_FILE:?Set GOONK_VISUAL_ENV_FILE}"
  exit
fi

retry_bounded bash -euo pipefail -c '
  cd "$1"
  export STORYBOOK_DISABLE_TELEMETRY=1
  if [ -f tests/quality/pnpm-lock.yaml ]; then
    pnpm --dir tests/quality install --frozen-lockfile --ignore-scripts
    pnpm --dir tests/quality run build-storybook
  else
    npm ci --prefix tests/quality --ignore-scripts
    npm --prefix tests/quality run build-storybook
  fi
' build-reference-storybook "$reference_dir"
test -s "$reference_dir/tests/quality/storybook-static/index.json"

mkdir -p "$bundle"
GIT_NO_LAZY_FETCH=1 git -C "$reference_dir" cat-file --batch-all-objects --batch-check='%(objectname)' |
  GIT_NO_LAZY_FETCH=1 git -C "$reference_dir" pack-objects --stdout > "$bundle/reference.gitpack"
tar -cf "$bundle/reference.tar" --exclude=.git --exclude=node_modules -C "$reference_dir" .
printf '%s %s\n' "$reference_run" "$reference_sha" > "$bundle/revision"
printf '%s\n' "$visual_changes" > "$bundle/changes"
