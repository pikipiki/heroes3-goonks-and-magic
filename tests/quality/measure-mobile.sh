set -euo pipefail
proof="$1"
test "$GITHUB_ACTIONS" = true
test "$GITHUB_REF_NAME" = migration/mesure-mobile-270102
test -d "$proof"
test "$(git rev-parse "$REVISION:work/browser-tests/mobile-upgrade-e2e.mjs")" = "$(git hash-object work/browser-tests/mobile-upgrade-e2e.mjs)"
pnpm --dir work/browser-tests install --frozen-lockfile --ignore-scripts
node work/browser-tests/node_modules/playwright-core/cli.js install --only-shell chromium webkit
for stage in before after; do
  patch="tests/quality/fixtures/mobile-$stage.diff"
  git apply --whitespace=error "$patch"
  entry=work/browser-tests/mobile-upgrade-e2e.mjs
  if test "$stage" = after; then entry=work/browser-tests/mobile-upgrade-e2e.mts; fi
  output="$proof/$stage.json"
  printf 'Testing %s\n' "$entry"
  GOONK_MOBILE_TRACE="$output" node --import ./tests/quality/mobile-completed.mts "$entry" | tee "$proof/$stage.log"
  grep -q '^PASS chromium:' "$proof/$stage.log"
  grep -q '^PASS webkit:' "$proof/$stage.log"
  jq -e 'type=="array" and length>0 and all(.[];type=="string")' "$output"
  git apply -R --whitespace=error "$patch"
done
cmp "$proof/before.json" "$proof/after.json"
cmp "$proof/before.log" "$proof/after.log"
sha256sum "$proof/"*.json
jq length "$proof/after.json"
