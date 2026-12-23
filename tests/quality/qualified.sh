#!/usr/bin/env bash
set -euo pipefail
check="$1"
shift
proof="${RUNNER_TEMP:-/nonexistent}/qualified/accepted/$check"
if [ -f "$proof" ]; then
  read -r run fingerprint < "$proof"
  staged="$(cat "$RUNNER_TEMP/packaged-fingerprint.txt" 2>/dev/null || true)"
  if [ "$fingerprint" = none ] || [ "$fingerprint" = "$staged" ]; then
    echo "Check $check reused from qualification run $run"
    exit 0
  fi
  echo "Check $check runs again: the packaged game differs from the qualified one"
fi
exec "$@"
