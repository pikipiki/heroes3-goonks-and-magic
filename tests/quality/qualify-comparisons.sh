#!/usr/bin/env bash
set -euo pipefail
export GOONK_VISUAL_IMPACT=0
reference="$1"
shift
baselines="$RUNNER_TEMP/goonk-visual-baseline"
records="$RUNNER_TEMP/goonk-compared"
review="$RUNNER_TEMP/goonk-review"
qualified="$RUNNER_TEMP/goonk-qualified"
mkdir -p "$baselines" "$records" "$review" "$qualified"
printf '%s\n' "$GITHUB_SHA" > "$qualified/qualified-sha.txt"

pages_comparison() {
  node --input-type=module -e '
    import { readFileSync } from "node:fs"
    import { pagesComparisons } from "./tests/quality/visual/matrix-plan.mjs"
    const workflow = readFileSync(".github/workflows/pages.yml", "utf8")
    const { artifact, folder } = pagesComparisons(workflow).get(process.argv[1])
    console.log(artifact, folder)
  ' "$1"
}

reference_is_reusable() {
  node --input-type=module -e '
    import { referenceIsReusable } from "./tests/quality/visual/ci-impact.mjs"
    const [suite, directory] = process.argv.slice(1)
    const reusable = await referenceIsReusable(process.cwd(), suite, directory, console.log)
    process.exitCode = reusable ? 0 : 1
  ' "$1" "$2"
}

find_baseline() {
  local suite="$1" artifact="$2" folder="$3"
  local directory="$baselines/$artifact" deployed="$baselines/deployed"
  if [ -z "${VISUAL_REFERENCE_RUN:-}" ]; then return 1; fi
  mkdir -p "$deployed"
  printf '%s\n' "$VISUAL_REFERENCE_SHA" > "$deployed/baseline-sha.txt"
  reference_is_reusable "$suite" "$deployed" || return 1
  if [ ! -d "$directory" ] &&
    ! gh run download "$VISUAL_REFERENCE_RUN" --repo "$GITHUB_REPOSITORY" -n "$artifact" -D "$directory"; then
    rm -rf "$directory"
    return 1
  fi
  reference_is_reusable "$suite" "$directory/$folder/actual"
}

record_part() {
  node --input-type=module -e '
    import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
    import { capturedImages } from "./tests/quality/visual/matrix-plan.mjs"
    const [destination, part, output, passed, seconds, baseline] = process.argv.slice(1)
    const report = `${output}/comparison.json`
    const compared = existsSync(report)
    const { results = [], comparisons = [], failures = [], differences = failures } = compared
      ? JSON.parse(readFileSync(report, "utf8"))
      : {}
    const [suite] = part.split(":")
    const captures = passed === "yes" && suite !== "hosted-library"
      ? readdirSync(`${output}/actual`).filter((file) => file.endsWith(".png"))
      : []
    const images = compared && suite !== "hosted-library"
      ? results.map(({ file }) => file)
      : captures
    const actual = `${output}/actual`
    const reports = suite !== "hosted-library" && existsSync(actual)
      ? readdirSync(actual).filter((file) => file.endsWith("-after.json") && !file.endsWith("-findings-after.json"))
      : []
    const captured = capturedImages(reports.map((file) => JSON.parse(readFileSync(`${actual}/${file}`, "utf8"))))
    const record = { part, suite, images, captured, compared, passed: passed === "yes",
      seconds: Number(seconds), reusedReference: baseline !== "", differences: differences.length,
      job: Number(process.env.GOONK_PART_JOB), revision: process.env.GITHUB_SHA,
      runner: `${process.env.ImageOS ?? ""}:${process.env.ImageVersion ?? ""}`, node: process.versions.node,
      reference: process.env.VISUAL_REFERENCE_SHA,
      declared: (process.env.GOONK_VISUAL_CHANGES ?? "").split(" ").filter(Boolean) }
    if (suite === "hosted-library") record.hostedCases = comparisons.map(({ name }) => name)
    writeFileSync(destination, JSON.stringify(record) + "\n")
    console.log(`Part ${part}: ${images.length} screens, ${seconds} s, reference ${baseline ? "reused" : "captured"}, passed: ${passed}`)
  ' "$@"
}

keep_screens() {
  local actual="$1/actual" destination="$qualified/$2/actual"
  mkdir -p "$destination"
  find "$actual" -maxdepth 1 \( -name '*.png' -o -name 'deps-*.json' -o -name baseline-sha.txt \) -exec cp {} "$destination/" \;
}

failed=()
for part in "$@"; do
  suite="${part%%:*}"
  shard=''
  if [ "$part" != "$suite" ]; then shard="${part#*:}"; fi
  passed=yes
  baseline=''
  started=$SECONDS
  if [ "$suite" = hosted-library ]; then
    output="$RUNNER_TEMP/goonk-hosted-library-comparison"
    GOONK_VISUAL_SHARD="$shard" bash tests/quality/compare-hosted-library.sh "$reference" "$output" || passed=no
  else
    location="$(pages_comparison "$suite")"
    read -r artifact folder <<< "$location"
    output="$RUNNER_TEMP/$folder"
    if find_baseline "$suite" "$artifact" "$folder"; then baseline="$baselines/$artifact"; fi
    GOONK_VISUAL_SHARD="$shard" GOONK_VISUAL_BASELINE="$baseline" \
      node tests/quality/compare-screen-matrix.mjs "$reference" "$output" "$suite" || passed=no
  fi
  name="${part//[:\/]/-}"
  if [ "$passed" = yes ] && [ "$suite" != hosted-library ]; then keep_screens "$output" "$folder"; fi
  record_part "$records/$name.json" "$part" "$output" "$passed" "$((SECONDS - started))" "$baseline"
  if [ "$passed" = no ]; then failed+=("$part"); fi
  if [ "$passed" = no ] || [ -n "$(ls -A "$output/differences" 2>/dev/null)" ]; then
    if [ -d "$output" ]; then mv "$output" "$review/$name"; fi
  fi
done
if [ "${#failed[@]}" -gt 0 ]; then
  printf 'Failed comparison: %s\n' "${failed[@]}" >&2
  exit 1
fi
