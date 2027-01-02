set -euo pipefail
proof="$1"
test "$GITHUB_ACTIONS" = true
test "$GITHUB_REF_NAME" = migration/mesure-classic-270102
test -d "$proof"
unset GH_TOKEN
pnpm --dir work/browser-tests install --frozen-lockfile --ignore-scripts
node work/browser-tests/node_modules/playwright-core/cli.js install --only-shell chromium webkit
node scripts/prepare-web.mts
export GOONK_TEST_SITE_ROOT
system_temp=$(node -p 'require("node:os").tmpdir()')
GOONK_TEST_SITE_ROOT=$(mktemp -d "${system_temp%/}/goonk-classic.XXXXXXXX")
export ISOLATION_HEADERS=1
GOONK_AUDIT_OUTPUT="$GOONK_TEST_SITE_ROOT" pnpm run build:web
node work/browser-tests/static-server.mjs > "$RUNNER_TEMP/classic-server.log" 2>&1 &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true' EXIT
curl --retry 5 --retry-connrefused --retry-delay 1 -fsS "$GOONK_TEST_ORIGIN/engine-build.json" | cmp - "$GOONK_TEST_SITE_ROOT/engine-build.json"
git apply --whitespace=error tests/quality/fixtures/classic-before.diff
failed=0
for scenario in en loot-artifacts team-ai wizardry-scroll bounty-combat espionage warehouses fr; do
  echo "Scenario $scenario"
  output="$proof/before-$scenario.json"
  if GOONK_CASES="$scenario" GOONK_CLASSIC_TRACE="$output" node --import ./tests/quality/classic-completed.mts work/browser-tests/wog-four-lots-classic-native-e2e.mjs | tee "$proof/before-$scenario.log"; then
    grep -q '^PASS ' "$proof/before-$scenario.log"
    jq -e 'type=="array" and length>0 and all(.[];type=="string")' "$output"
    jq length "$output"
  else
    failed=1
  fi
done
exit "$failed"
