#!/usr/bin/env bash
set -euo pipefail
folder=tests/quality/engine-journeys
parts=()
for file in "$folder"/*.txt; do
  parts+=("$(basename "$file" .txt)")
done

prepare_match_server() {
  export GOONK_MATCH_SERVER_FOLDER="${GOONK_MATCH_SERVER_FOLDER:-${RUNNER_TEMP:-/tmp}/goonk-match-server}"
  bash tests/quality/match-server.sh
  export GOONK_MATCH_SERVER="$GOONK_MATCH_SERVER_FOLDER/install/bin/vcmiserver"
}

case "$1" in
  --parts) printf '%s\n' "${parts[@]}" | jq -Rnc '[inputs]' ;;
  --list) bash tests/quality/packaged-checks.sh --list "${parts[@]}" ;;
  all)
    prepare_match_server
    bash tests/quality/packaged-checks.sh "${parts[@]}"
    ;;
  *)
    if [ ! -f "$folder/$1.txt" ]; then
      echo "Unknown part: $1" >&2
      exit 1
    fi
    if [[ "$1" == hosted-* ]]; then prepare_match_server; fi
    bash tests/quality/packaged-checks.sh "$1"
    ;;
esac
