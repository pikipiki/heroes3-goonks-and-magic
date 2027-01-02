#!/usr/bin/env bash
set -euo pipefail
entry="$1"
proof="$2"
base=https://pikipiki.github.io/heroes3-goonks-and-magic
mkdir "$entry"
gh run list -R "$GITHUB_REPOSITORY" --workflow pages.yml --branch main --status success --limit 1 --json databaseId,headSha |
  jq -e '.[0] | select((.databaseId | type) == "number" and (.headSha | test("^[a-f0-9]{40}$")))' > "$proof/publication.json"
run="$(jq -er .databaseId "$proof/publication.json")"
revision="$(jq -er .headSha "$proof/publication.json")"
gh run download -R "$GITHUB_REPOSITORY" "$run" --name pages-public-checksums --dir "$entry"
git fetch --no-tags --depth=1 origin "$revision"
git diff --exit-code "$revision" HEAD -- web/hosting-index.html web/boot-screen.css
boot_path() {
  if git cat-file -e "$1:web/hosting-bootstrap.mjs" 2>/dev/null; then
    printf '%s\n' web/hosting-bootstrap.mjs
  else
    git cat-file -e "$1:generated/web/hosting-bootstrap.mjs"
    printf '%s\n' generated/web/hosting-bootstrap.mjs
  fi
}
published_boot="$(boot_path "$revision")"
candidate_boot="$(boot_path HEAD)"
git show "$revision:$published_boot" > "$proof/published-bootstrap.mjs"
git show "HEAD:$candidate_boot" > "$proof/candidate-bootstrap.mjs"
cmp "$proof/published-bootstrap.mjs" "$proof/candidate-bootstrap.mjs"
imports=()
if [[ "$published_boot" == generated/* ]]; then
  imports=(hosted-game-location.mjs hosting-retry-state.mjs hosting-startup-gate.mjs)
  for file in "${imports[@]}"; do
    git diff --exit-code "$revision" HEAD -- "generated/web/$file"
    git cat-file -e "HEAD:generated/web/$file"
  done
fi
for file in index.html hosting-bootstrap.mjs dosvcmi.png "${imports[@]}"; do
  curl --proto '=https' --fail --silent --show-error --max-time 30 --output "$entry/$file" "$base/$file?revision=$revision"
done
record_source() {
  printf '%s  %s\n' "$(git show "$revision:$1" | sha256sum | cut -d ' ' -f 1)" "$2"
}
{
  record_source "$published_boot" hosting-bootstrap.mjs
  for file in "${imports[@]}"; do
    record_source "generated/web/$file" "$file"
  done
  record_source work/vcmi-wasm/lib/html5/dosvcmi.png dosvcmi.png
} > "$entry/published-sources.txt"
(
  cd "$entry"
  awk '$2 == "index.html" {print}' goonk-pages-sha256.txt > index-sha256.txt
  sha256sum -c index-sha256.txt
  sha256sum -c published-sources.txt
)
git ls-tree -r --name-only "$revision" -- web | grep '\.css$' | while read -r file; do
  record_source "$file" "$file"
done >> "$entry/published-sources.txt"

if [[ "${GITHUB_REF_NAME:-}" == migration/mesure-reprise-combat-270102 ]]; then
  bash tests/quality/measure-hosted.sh "$proof"
fi
