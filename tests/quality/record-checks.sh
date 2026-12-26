#!/usr/bin/env bash
set -euo pipefail
name="$1"
folder="$RUNNER_TEMP/goonk-checked"
boot="$RUNNER_TEMP/goonk-temporary-boot-comparison/comparison.json"
fingerprint="$(cat "$RUNNER_TEMP/packaged-fingerprint.txt" 2>/dev/null || true)"
public_fingerprint="$(cat "$RUNNER_TEMP/public-fingerprint.txt" 2>/dev/null || true)"
differences=null
if [ -f "$boot" ]; then differences="$(jq '[.[] | select(.changedPixels > 0)] | length' "$boot")"; fi
mkdir -p "$folder"
jq -n --rawfile cases "${CLASSIC_CASE_FILE:-/dev/null}" --rawfile passed "$RUNNER_TEMP/passed-checks.txt" --arg name "$name" --arg revision "$GITHUB_SHA" \
  --arg reference "${VISUAL_REFERENCE_SHA:-}" --arg declared "${GOONK_VISUAL_CHANGES:-}" \
  --arg fingerprint "$fingerprint" --arg publicFingerprint "$public_fingerprint" --arg runner "${ImageOS:-}:${ImageVersion:-}" --arg node "$(node -p 'process.versions.node')" --argjson differences "$differences" '
  {
    name: $name,
    revision: $revision,
    reference: $reference,
    declared: ($declared | split(" ") | map(select(. != ""))),
    fingerprint: $fingerprint,
    publicFingerprint: $publicFingerprint,
    runner: $runner,
    node: $node,
    temporaryBootDifferences: $differences,
    checks: ($passed | split("\n") | map(select(. != "")))
  } + (if $cases == "" then {} else {cases: ($cases | split("\n") | map(select(. != "")))} end)' | tee "$folder/$name.json"
