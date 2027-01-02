set -euo pipefail
proof="$1"
test "$GITHUB_ACTIONS" = true
test "$GITHUB_REPOSITORY" = pikipiki/heroes3-goonks-and-magic
test "$GITHUB_EVENT_NAME" = workflow_dispatch
test "$GITHUB_REF_NAME" = migration/mesure-wog-options-270102
test -d "$proof"
unset GH_TOKEN
case "$MOBILE_CASE" in
  castle) scenarios=(castle-upgrades commander-artifacts machine-participation);;
  weeks) scenarios=(monster-weeks monster-week-extras adventure-economy adventure-rules);;
  classes) scenarios=(advanced-class-progression advanced-class-masteries map-rule-selection advanced-artifact-sets);;
  services) scenarios=(adventure-services adventure-services-placement advanced-wizard-set advanced-class-artifacts advanced-commander-career);;
  secondary) scenarios=(enhanced-secondary-adventure enhanced-secondary-magic enhanced-eagle-eye-creature enhanced-secondary-stats enhanced-armorer);;
  *) exit 2;;
esac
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
exit "$failed"
