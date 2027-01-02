#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "$GITHUB_REPOSITORY" = pikipiki/heroes3-goonks-and-magic
test "$GITHUB_REF_NAME" = migration/mesure-tours-270102
test "$GITHUB_EVENT_NAME" = workflow_dispatch
proof="$1"
work="$RUNNER_TEMP/goonk-match-server"
mkdir "$work"
before=tests/quality/fixtures/hosted-before.diff
after=tests/quality/fixtures/hosted-after.diff
echo "8713a92af6ee56c32b52cdc385791a83ce0b4a1188b8e5627ceede366e3c3a0a  $before" | sha256sum -c -
echo "226068919ba92c4970fca5c63aa362fe4d597073101d5e703f67347da583483d  $after" | sha256sum -c -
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
entries=(shared-battle-native-e2e hosted-second-battle-native-e2e hosted-battle-native-e2e contextual-battle-e2e)
result=0
for entry in "${entries[@]}"; do
  filename="work/browser-tests/$entry.mts"
  if ! test -f "$filename"; then filename="work/browser-tests/$entry.mjs"; fi
  browsers=(chromium)
  if test "$entry" = shared-battle-native-e2e; then browsers+=(webkit); fi
  for browser in "${browsers[@]}"; do
    for phase in before after; do
      patch="tests/quality/fixtures/hosted-$phase.diff"
      git apply --whitespace=error "$patch"
      output="$proof/$phase-$entry-$browser.json"
      printf 'Measuring %s %s %s\n' "$phase" "$filename" "$browser"
      if ! GOONK_HOSTED_TRACE="$output" TEST_BROWSER="$browser" node --import ./work/browser-tests/register-migrated-fixtures.mts --import ./tests/quality/hosted-completed.mts "$filename"; then
        result=1
        git apply -R "$patch"
        break
      fi
      git apply -R "$patch"
      jq -e 'type=="array" and length>0 and all(.[];type=="string")' "$output"
      if test "$phase" = after; then cmp "$output" "$proof/before-$entry-$browser.json" || result=1; fi
      jq length "$output"
      sha256sum "$output"
    done
  done
done
exit "$result"
