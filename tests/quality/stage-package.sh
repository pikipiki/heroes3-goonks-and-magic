#!/usr/bin/env bash
set -euo pipefail
package_fingerprint() {
  (cd "$1" && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum | cut -d' ' -f1)
}

if [ "${1:-}" = --fingerprint ]; then
  package_fingerprint "$2"
  exit
fi

engine_archive_path() {
  node --input-type=module -e 'import {engineArchivePath} from "./scripts/engine-archive-path.mts"; console.log(engineArchivePath())'
}

fetch_engine_archive() (
  local archive object shared temporary attempt
  archive="$(engine_archive_path)"
  [[ "$archive" == outputs/* && "$archive" != *$'\n'* ]]
  object="$(git rev-parse --verify "HEAD:$archive")"
  shared="${GOONK_ENGINE_ARCHIVE_DIR:-}/${archive##*/}"
  mkdir -p "$(dirname "$archive")"

  if [[ -s "$archive" && "$(git hash-object "$archive")" == "$object" ]]; then
    return
  fi

  temporary="$(mktemp "${archive}.partial.XXXXXXXX")"
  trap 'rm -f -- "$temporary"' EXIT
  if [[ -n "${GOONK_ENGINE_ARCHIVE_DIR:-}" && -s "$shared" &&
        "$(git hash-object "$shared")" == "$object" ]]; then
    cp -- "$shared" "$temporary"
  else
    for attempt in 1 2; do
      if timeout 3m git cat-file blob "$object" > "$temporary" &&
         [[ -s "$temporary" && "$(git hash-object "$temporary")" == "$object" ]]; then
        break
      fi
      printf 'Engine archive download failed on attempt %s.\n' "$attempt" >&2
      : > "$temporary"
    done
  fi
  test -s "$temporary"
  test "$(git hash-object "$temporary")" = "$object"
  mv -f -- "$temporary" "$archive"
  trap - EXIT
)

case "${1:-}" in
  --archive-path) engine_archive_path; exit ;;
  --fetch-archive) fetch_engine_archive; exit ;;
esac

system_temp=$(node -p 'require("node:os").tmpdir()')
GOONK_AUDIT_OUTPUT=$(mktemp -d "${system_temp%/}/goonk-native-ci.XXXXXX")
export GOONK_AUDIT_OUTPUT
pnpm run build:web
printf 'GOONK_TEST_SITE_ROOT=%s\n' "$GOONK_AUDIT_OUTPUT" >> "$GITHUB_ENV"
fingerprint="$(package_fingerprint "$GOONK_AUDIT_OUTPUT")"
printf '%s\n' "$fingerprint" > "$RUNNER_TEMP/packaged-fingerprint.txt"
echo "Packaged game fingerprint: $fingerprint"
