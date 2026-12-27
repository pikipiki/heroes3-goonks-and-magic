#!/usr/bin/env bash
set -euo pipefail

mode="$1"
check="$2"
plan=.github/preflight-lot.json
case "$check" in
  suites|storybook|lifecycle|coverage|gameplay|visual|engine) ;;
  *) echo "Unknown preflight check: $check" >&2; exit 1 ;;
esac
jq -e '
  def names: type == "array" and all(.[]; type == "string" and length > 0) and length == (unique | length);
  (.storybook | names) and (.lifecycle | names) and
  (.coverage | (.modules | names) and (.tests | names) and ((.modules | length > 0) == (.tests | length > 0))) and
  (.visual | type == "array" and all(.[]; (.suite | test("^[a-z0-9-]+$")) and (.screens | names and length > 0))) and
  (.engine | names)
' "$plan" >/dev/null

if [[ "$mode" == plan ]]; then
  enabled="$(jq -r --arg check "$check" '
    if $check == "suites" then true
    elif $check == "coverage" then (.coverage.modules | length > 0)
    elif $check == "gameplay" or $check == "visual" then
      any(.visual[]; (.suite == "gameplay") == ($check == "gameplay"))
    else (.[$check] | length > 0)
    end
  ' "$plan")"
  printf 'enabled=%s\n' "$enabled" >> "$GITHUB_OUTPUT"
  exit
fi
test "$mode" = run

engine_archive() {
  local archive
  archive="$(sed -n "s/^const archive='\(outputs\/[^']*\)',marker=.*$/\1/p" scripts/prepare-web.mjs)"
  test -n "$archive"
  mkdir -p "$(dirname "$archive")"
  git cat-file blob "HEAD:$archive" > "$archive"
}

run_coverage() {
  local filename
  local include=()
  local selection=()
  while IFS= read -r filename; do
    [[ "$filename" =~ ^(generated/web|src|tests/quality|web)/[a-zA-Z0-9_./-]+\.(mjs|js|mts|ts|tsx)$ ]]
    test -f "$filename"
    include+=("--coverage.include=$filename")
  done < <(jq -r '.coverage.modules[]' "$plan")
  while IFS= read -r filename; do
    [[ "$filename" =~ ^(tests/quality|src)/[a-zA-Z0-9_./-]+\.test\.(mjs|mts|ts|tsx)$ ]]
    test -f "$filename"
    selection+=("$filename")
  done < <(jq -r '.coverage.tests[]' "$plan")
  pnpm run build:ui
  pnpm --dir tests/quality exec vitest run --maxWorkers=4 --coverage "${include[@]}" "${selection[@]}"
}

run_visual() {
  local selection suite screens
  pnpm run build:ui
  GOONK_VISUAL_ENV_FILE="$RUNNER_TEMP/preflight-reference.env"     bash tests/quality/visual-reference.sh --prepare-web-only
  while IFS='=' read -r name value; do export "$name=$value"; done < "$RUNNER_TEMP/preflight-reference.env"
  while IFS= read -r selection; do
    suite="$(jq -r .suite <<< "$selection")"
    screens="$(jq -r '.screens | join(",")' <<< "$selection")"
    GOONK_PREFLIGHT_SCREENS="$screens"       node tests/quality/compare-screen-matrix.mjs "$GOONK_VISUAL_REFERENCE" "$RUNNER_TEMP/preflight-$suite" "$suite"
  done < <(jq -c --arg check "$check" '.visual[] | select((.suite == "gameplay") == ($check == "gameplay"))' "$plan")
}

run_engine() {
  local label available
  local parts=()
  mapfile -t parts < <(bash tests/quality/engine-journeys.sh --parts |
    jq -r '.[] | select(startswith("hosted-") | not)')
  available="$(bash tests/quality/packaged-checks.sh --list 1 2 3 classic "${parts[@]}")"
  while IFS= read -r label; do
    grep -Fxq -- "$label" <<< "$available" || { echo "Unknown packaged check: $label" >&2; exit 1; }
  done < <(jq -r '.engine[]' "$plan")
  export PACKAGED_CHECKS="$(jq -r '.engine | join("|")' "$plan")"
  export GOONK_TEST_ORIGIN=http://127.0.0.1:8767
  local system_temp
  system_temp="$(node -p 'require("node:os").tmpdir()')"
  GOONK_TEST_SITE_ROOT="$(mktemp -d "${system_temp%/}/goonk-preflight-engine.XXXXXXXX")"
  export GOONK_TEST_SITE_ROOT
  trap 'rm -rf -- "$GOONK_TEST_SITE_ROOT"' EXIT
  engine_archive
  node scripts/prepare-web.mjs
  GOONK_AUDIT_OUTPUT="$GOONK_TEST_SITE_ROOT" pnpm run build:web
  ISOLATION_HEADERS=1 bash tests/quality/packaged-checks.sh 1 2 3 classic "${parts[@]}"
}

case "$check" in
  suites)
    engine_archive
    bash tests/quality/qualification-suites.sh
    pnpm --dir tests/quality exec vitest run --maxWorkers=2 player-journeys.test.mjs qualification-workflow.test.mjs preflight-workflow.test.mts visual-matrix-plan-contract.test.mjs
    ;;
  storybook)
    mapfile -t stories < <(jq -r '.storybook[]' "$plan")
    for story in "${stories[@]}"; do
      [[ "$story" =~ ^src/[a-zA-Z0-9_./-]+\.stories\.tsx$ ]]
      test -f "$story"
    done
    pnpm --dir tests/quality run test:storybook "${stories[@]}"
    ;;
  lifecycle)
    pnpm run build:ui
    LIFECYCLE_JOURNEYS="$(jq -r '.lifecycle | join(",")' "$plan")" \
      pnpm --dir tests/quality run test:lifecycle
    ;;
  coverage) run_coverage ;;
  gameplay|visual) run_visual ;;
  engine) run_engine ;;
esac
