#!/usr/bin/env bash
set -euo pipefail
system_temp=$(node -p 'require("node:os").tmpdir()')
GOONK_AUDIT_OUTPUT=$(mktemp -d "${system_temp%/}/goonk-native-ci.XXXXXX")
export GOONK_AUDIT_OUTPUT
pnpm run build:web
printf 'GOONK_TEST_SITE_ROOT=%s\n' "$GOONK_AUDIT_OUTPUT" >> "$GITHUB_ENV"
fingerprint="$(cd "$GOONK_AUDIT_OUTPUT" && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum | cut -d' ' -f1)"
printf '%s\n' "$fingerprint" > "$RUNNER_TEMP/packaged-fingerprint.txt"
echo "Packaged game fingerprint: $fingerprint"
