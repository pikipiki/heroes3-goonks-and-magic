#!/usr/bin/env bash
set -euo pipefail
reference="$1"
output="$2"
log="$(mktemp)"
trap 'rm -f "$log"' EXIT
for attempt in 1 2 3; do
  if bash tests/quality/visual-reference.sh --compare tests/quality/compare-hosted-library.mjs "$reference" "$output" 2>&1 | tee "$log"; then
    exit 0
  fi
  if ! grep -q 'Hosted library capture failed' "$log" ||
    ! grep -q 'Execution context was destroyed, most likely because of a navigation' "$log"; then
    exit 1
  fi
  echo "Attempt $attempt lost its browser context before comparison."
done
exit 1
