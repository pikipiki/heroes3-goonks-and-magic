#!/usr/bin/env bash
set -euo pipefail
entry="$1"
proof="$2"
base=https://pikipiki.github.io/heroes3-goonks-and-magic
mkdir "$entry"
cp "$proof/reference.json" "$proof/publication.json"
run="$(jq -er .databaseId "$proof/publication.json")"
revision="$(jq -er .headSha "$proof/publication.json")"
gh run download -R "$GITHUB_REPOSITORY" "$run" --name pages-public-checksums --dir "$entry"
git diff --exit-code "$revision" HEAD -- web/hosting-index.html web/hosting-bootstrap.mjs web/boot-screen.css
for file in index.html hosting-bootstrap.mjs dosvcmi.png; do
  curl --proto '=https' --fail --silent --show-error --max-time 30 --output "$entry/$file" "$base/$file?revision=$revision"
done
(cd "$entry" && awk '$2 == "index.html" {print}' goonk-pages-sha256.txt | sha256sum --check)
git show "$revision:web/hosting-bootstrap.mjs" | cmp - "$entry/hosting-bootstrap.mjs"
