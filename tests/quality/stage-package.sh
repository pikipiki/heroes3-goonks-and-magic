#!/usr/bin/env bash
set -euo pipefail
package_fingerprint() {
  (cd "$1" && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum | cut -d' ' -f1)
}

if [ "${1:-}" = --fingerprint ]; then
  package_fingerprint "$2"
  exit
fi

system_temp=$(node -p 'require("node:os").tmpdir()')
GOONK_AUDIT_OUTPUT=$(mktemp -d "${system_temp%/}/goonk-native-ci.XXXXXX")
export GOONK_AUDIT_OUTPUT
pnpm run build:web
printf 'GOONK_TEST_SITE_ROOT=%s\n' "$GOONK_AUDIT_OUTPUT" >> "$GITHUB_ENV"
fingerprint="$(package_fingerprint "$GOONK_AUDIT_OUTPUT")"
printf '%s\n' "$fingerprint" > "$RUNNER_TEMP/packaged-fingerprint.txt"
echo "Packaged game fingerprint: $fingerprint"
