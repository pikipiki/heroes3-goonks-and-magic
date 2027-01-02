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
for phase in before after; do
  patch="tests/quality/fixtures/classic-$phase.diff"
  git apply --whitespace=error "$patch"
  for scenario in en loot-artifacts team-ai; do
    echo "Scenario $scenario $phase"
    output="$proof/$phase-$scenario.json"
    GOONK_CASES="$scenario" GOONK_CLASSIC_TRACE="$output" node --import ./tests/quality/classic-completed.mts work/browser-tests/wog-four-lots-classic-native-e2e.mjs | tee "$proof/$phase-$scenario.log"
    grep -q '^PASS ' "$proof/$phase-$scenario.log"
    jq -e 'type=="array" and length>0 and all(.[];type=="string")' "$output"
    jq length "$output"
  done
  git apply -R --whitespace=error "$patch"
done
for scenario in en loot-artifacts team-ai; do
  cmp "$proof/before-$scenario.json" "$proof/after-$scenario.json"
  cmp "$proof/before-$scenario.log" "$proof/after-$scenario.log"
done
jq -e 'any(.[];startswith("wog-four-lots-karmic#"))' "$proof/after-en.json"
jq -e 'any(.[];startswith("wog-four-lots-artifact-loot#"))' "$proof/after-loot-artifacts.json"
jq -e 'any(.[];startswith("wog-four-lots-ai#"))' "$proof/after-team-ai.json"
