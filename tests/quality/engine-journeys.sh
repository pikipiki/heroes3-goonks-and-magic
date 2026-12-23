#!/usr/bin/env bash
set -euo pipefail
folder=tests/quality/engine-journeys
parts=()
for file in "$folder"/*.txt; do
  parts+=("$(basename "$file" .txt)")
done

case "$1" in
  --parts) printf '%s\n' "${parts[@]}" | jq -Rnc '[inputs]' ;;
  --list) bash tests/quality/packaged-checks.sh --list "${parts[@]}" ;;
  all) bash tests/quality/packaged-checks.sh "${parts[@]}" ;;
  *)
    if [ ! -f "$folder/$1.txt" ]; then
      echo "Unknown part: $1" >&2
      exit 1
    fi
    bash tests/quality/packaged-checks.sh "$1"
    ;;
esac
