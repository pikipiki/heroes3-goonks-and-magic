set -euo pipefail
proof="$1"
test "$GITHUB_ACTIONS" = true
test "$GITHUB_REPOSITORY" = pikipiki/heroes3-goonks-and-magic
test "$GITHUB_EVENT_NAME" = workflow_dispatch
test "$GITHUB_REF_NAME" = migration/parite-henchmen-270102
test -d "$proof"
unset GH_TOKEN
case "$MOBILE_CASE" in
  castle) scenarios=(castle-upgrades); module=castle-upgrade;;
  weeks) scenarios=(monster-weeks monster-week-extras); module=monster-weeks;;
  magic) scenarios=(enhanced-secondary-magic enhanced-eagle-eye-creature); module=enhanced-secondary-magic;;
  stats) scenarios=(enhanced-secondary-stats enhanced-armorer); module=enhanced-secondary-stats;;
  exploration) scenarios=(enhanced-secondary-adventure); module=enhanced-secondary-adventure;;
  *) exit 2;;
esac
test -f "tests/quality/fixtures/$module-candidate.txt"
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
runner=work/browser-tests/wog-henchmen-native-e2e.mjs
source="work/browser-tests/wog-$module-cases.mjs"
candidate="work/browser-tests/wog-$module-cases.mts"
test -f "$source"
test ! -e "$candidate"
node --input-type=module-typescript - "$source" "$candidate" "$module" <<'NODE'
import { readFileSync } from 'node:fs'
import { guardedMigrationDifference } from './tests/quality/migration-narrowing-guards.mts'
import assert from 'node:assert/strict'
const [source, candidate, name] = process.argv.slice(2)
assert(source && candidate && name)
const before = readFileSync(source, 'utf8')
const after = readFileSync('tests/quality/fixtures/'+name+'-candidate.txt', 'utf8')
assert.equal(guardedMigrationDifference(before, after, candidate), undefined)
NODE
for phase in before after; do
  if test "$phase" = after; then
    cp "tests/quality/fixtures/$module-candidate.txt" "$candidate"
    python3 - "$runner" "$module" <<'CHECK'
from pathlib import Path
import sys
runner = Path(sys.argv[1])
module = sys.argv[2]
original = runner.read_text()
needle = f"import('./wog-{module}-cases.mjs')"
assert original.count(needle) == {'castle-upgrade': 1, 'monster-weeks': 2, 'enhanced-secondary-stats': 1, 'enhanced-secondary-magic': 1, 'enhanced-secondary-adventure': 1}[module]
runner.write_text(original.replace(needle, needle.replace('.mjs', '.mts')))
CHECK
  fi
  for scenario in "${scenarios[@]}"; do
    echo "$phase $scenario"
    output="$proof/$phase-$scenario.json"
    export REVIEW_OUTPUT="$RUNNER_TEMP/review-$phase-$scenario"
    CASES="$scenario" GOONK_NODE_ASSERTION_TRACE="$output" node --import ./tests/quality/henchmen-assertions.mts "$runner"
    report="$REVIEW_OUTPUT/result.json"
    jq -e '.passed == true and (.errors|length)==0' "$report"
    jq -e '(.completed|length)>0 and (.completed|length)==([.assertions[]]|add)' "$output"
    sha256sum "$report" | cut -d' ' -f1 > "$proof/$phase-$scenario.sha256"
    if test "$phase" = after; then
      cmp "$proof/before-$scenario.json" "$output"
      cmp "$RUNNER_TEMP/review-before-$scenario/result.json" "$report"
      jq '.completed|length' "$output"
    fi
  done
done
