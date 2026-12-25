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
deployed="$(gh run list --repo "$GITHUB_REPOSITORY" --workflow pages.yml --branch main --status success --limit 1 --json databaseId,headSha --jq '.[0] | "\(.databaseId) \(.headSha)"')"
read -r reference_run reference_sha <<< "$deployed"
test -n "$reference_sha"
echo "Reference $reference_sha from run $reference_run"
visual_changes="$(gh api "repos/$GITHUB_REPOSITORY/compare/$reference_sha...$GITHUB_SHA" --jq '.commits[].commit.message' |
  { grep -iE '^visual-change:[[:space:]]*[a-z0-9-]+([[:space:]]*,[[:space:]]*[a-z0-9-]+)*[[:space:]]*$' || true; } |
  sed -E 's/^[^:]*:[[:space:]]*//' | tr ',\n' '  ' | xargs)"
echo "Declared visual changes: ${visual_changes:-none}"
if printf '%s\n' $visual_changes | grep -qx all; then exit 1; fi
git fetch --no-tags --depth=1 origin "$reference_sha"
reference_dir="$RUNNER_TEMP/reference"
mkdir "$reference_dir"
reference_sources=(src web tests/quality)
if git cat-file -e "$reference_sha:generated/web" 2>/dev/null; then
  reference_sources+=(generated/web)
fi
git archive "$reference_sha" package.json pnpm-lock.yaml pnpm-workspace.yaml scripts/build-ui.mjs "${reference_sources[@]}" | tar -xf - -C "$reference_dir"
(cd "$reference_dir" && pnpm install --frozen-lockfile --ignore-scripts && pnpm run build:ui)
{
  printf 'VISUAL_REFERENCE_RUN=%s\n' "$reference_run"
  printf 'VISUAL_REFERENCE_SHA=%s\n' "$reference_sha"
  printf 'GOONK_VISUAL_REFERENCE=%s\n' "$reference_dir"
  printf 'GOONK_VISUAL_CHANGES=%s\n' "$visual_changes"
} >> "$GITHUB_ENV"
