#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "$GITHUB_REPOSITORY" = pikipiki/heroes3-goonks-and-magic
test "$GITHUB_REF_NAME" = migration/mesure-rapide-270102
test "$GITHUB_EVENT_NAME" = workflow_dispatch
proof="$1"
work="$RUNNER_TEMP/goonk-match-server"
mkdir "$work"
before=tests/quality/fixtures/hosted-before.diff
after=tests/quality/fixtures/hosted-after.diff
echo "2db18af0331e29a4b391c167d105fe1f1b94e627c448b56300f659a135a860da  $before" | sha256sum -c -
echo "3d9fce1574610737e8e16eef2bc48cc578aec45b5286b04ee60276f2c492b1a7  $after" | sha256sum -c -
gh api "repos/$GITHUB_REPOSITORY/actions/artifacts/18458027087/zip" > "$work/server.zip"
echo "9143d5fa0dde10117d4411ae4b5e1a52edce6c94d83397cfda9c1ade6f9e6e90  $work/server.zip" | sha256sum -c -
unset GH_TOKEN
(
  cd "$work"
  unzip -q server.zip
  test "$(cat source-sha.txt)" = c78487f30c9d2b3d130de002cbab1dce3a6fea1e
  sha256sum -c server.sha256
  tar -xf server.tar
)
export GOONK_MATCH_SERVER_FOLDER="$work"
export GOONK_MATCH_SERVER="$work/install/bin/vcmiserver"
test -x "$GOONK_MATCH_SERVER"
test -r "$work/install/share/vcmi/config/filesystem.json"
bash tests/quality/match-server.sh
pnpm --dir work/browser-tests install --frozen-lockfile --ignore-scripts
node node_modules/playwright-core/cli.js install --only-shell chromium webkit
node scripts/prepare-web.mts
system_temp=$(node -p 'require("node:os").tmpdir()')
GOONK_TEST_SITE_ROOT=$(mktemp -d "${system_temp%/}/goonk-hosted-replay.XXXXXXXX")
export GOONK_TEST_SITE_ROOT
export ISOLATION_HEADERS=1
GOONK_AUDIT_OUTPUT="$GOONK_TEST_SITE_ROOT" pnpm run build:web
node work/browser-tests/static-server.mjs > "$work/server.log" 2>&1 &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true' EXIT
curl --retry 5 --retry-connrefused --retry-delay 1 -fsS "$GOONK_TEST_ORIGIN/engine-build.json" | cmp - "$GOONK_TEST_SITE_ROOT/engine-build.json"
entries=(battle-replay-native-e2e leave-after-battle-native-e2e)
for phase in before after; do
  patch="tests/quality/fixtures/hosted-$phase.diff"
  git apply --whitespace=error "$patch"
  for entry in "${entries[@]}"; do
    filename="work/browser-tests/$entry.mts"
    test -f "$filename"
    output="$proof/$phase-$entry.json"
    printf 'Measuring %s %s\n' "$phase" "$filename"
    GOONK_HOSTED_TRACE="$output" TEST_BROWSER=chromium node --import ./work/browser-tests/register-migrated-fixtures.mts --import ./tests/quality/hosted-completed.mts "$filename" | tee "$proof/$phase-$entry.log"
    grep -q "^PASS " "$proof/$phase-$entry.log"
    jq -e 'any(.[];startswith("quick-battle-steps#"))' "$output"
    jq -e 'type=="array" and length>0 and all(.[];type=="string")' "$output"
    if test "$phase" = after; then cmp "$output" "$proof/before-$entry.json"; cmp "$proof/before-$entry.log" "$proof/after-$entry.log"; fi
    jq length "$output"
    sha256sum "$output"
  done
  if test "$phase" = before; then git apply -R "$patch"; fi
done
