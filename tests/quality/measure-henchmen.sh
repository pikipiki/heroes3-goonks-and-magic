set -euo pipefail
proof="$1"
test "$GITHUB_ACTIONS" = true
test "$GITHUB_REPOSITORY" = pikipiki/heroes3-goonks-and-magic
test "$GITHUB_EVENT_NAME" = workflow_dispatch
test "$GITHUB_REF_NAME" = migration/mesure-machines-270102
test -d "$proof"
unset GH_TOKEN
test "$MOBILE_CASE" = machines
scenarios=(machine-participation)
export MACHINE_LAYOUT_REVIEW="$proof/war-machines"
export MACHINE_LAYOUT_CHECK=1
pnpm --dir work/browser-tests install --frozen-lockfile --ignore-scripts
node work/browser-tests/node_modules/playwright-core/cli.js install --only-shell chromium
node scripts/prepare-web.mts
export GOONK_TEST_SITE_ROOT
system_temp=$(node -p 'require("node:os").tmpdir()')
GOONK_TEST_SITE_ROOT=$(mktemp -d "${system_temp%/}/goonk-henchmen.XXXXXXXX")
export GOONK_ENGINE_DIR="$GITHUB_WORKSPACE/work/vcmi-wasm/emscripten/html5"
export GOONK_TEST_ORIGIN=http://127.0.0.1:8797
export PORT=8797
export ISOLATION_HEADERS=0
GOONK_AUDIT_OUTPUT="$GOONK_TEST_SITE_ROOT" pnpm run build:web
node work/browser-tests/static-server.mjs > "$RUNNER_TEMP/henchmen-server.log" 2>&1 &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true' EXIT
curl --retry 5 --retry-connrefused --retry-delay 1 -fsS "$GOONK_TEST_ORIGIN/engine-build.json" | cmp - "$GOONK_TEST_SITE_ROOT/engine-build.json"
failed=0
for scenario in "${scenarios[@]}"; do
  echo "Scenario $scenario"
  output="$proof/before-$scenario.json"
  export REVIEW_OUTPUT="$RUNNER_TEMP/review-$scenario"
  if CASES="$scenario" GOONK_NODE_ASSERTION_TRACE="$output" node --import ./tests/quality/henchmen-assertions.mts work/browser-tests/wog-henchmen-native-e2e.mjs &&
    jq -e '.passed == true and (.errors|length)==0' "$REVIEW_OUTPUT/result.json" &&
    jq -e '(.completed|length)>0 and (.completed|length)==([.assertions[]]|add)' "$output"; then
    jq '.completed|length' "$output"
  else
    failed=1
  fi
done
for size in portrait landscape compact-portrait compact-landscape; do
  test -s "$MACHINE_LAYOUT_REVIEW-$size.png"
done
test "$(jq '.completed|length' "$output")" = 20
sha256sum "$REVIEW_OUTPUT/result.json" | cut -d' ' -f1 > "$proof/before-machine-participation.sha256"
exit "$failed"
