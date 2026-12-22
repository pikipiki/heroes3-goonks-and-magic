#!/usr/bin/env bash
set -euo pipefail
baseline_dir="$1"
artifact="$2"
list="$(mktemp)"

node --input-type=module -e '
  import { readFileSync, writeFileSync } from "node:fs"
  import { outdatedReferences } from "./tests/quality/visual/ci-impact.mjs"
  const [baselineDir, artifact, list] = process.argv.slice(1)
  const workflow = readFileSync(".github/workflows/pages.yml", "utf8")
  const outdated = await outdatedReferences(process.cwd(), { workflow, artifact, baselineDir }, console.error)
  writeFileSync(list, outdated.map((directory) => `${directory}\n`).join(""))
' "$baseline_dir" "$artifact" "$list"

count=0
while IFS= read -r directory; do
  rm -r "$directory"
  count=$((count + 1))
done < "$list"
rm "$list"
echo "$count"
