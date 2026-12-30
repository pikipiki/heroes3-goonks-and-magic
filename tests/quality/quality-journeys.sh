#!/usr/bin/env bash
set -euo pipefail
journeys=(wog-setup storage-bridges spell-reuse weekly-recruits map-rail tight-phones cave-builder header-titles picker-layout stat-cards bounded-concealment online-rail choice-return tap-through creature-sheets recruitment-sheets battle-panels offline-play)

browser() {
  node work/browser-tests/retry-browser-crash.mts "work/browser-tests/$1.mjs"
}

storage_bridges() {
  local coverage="$RUNNER_TEMP/storage-bridge-coverage"
  mkdir -p "$coverage"
  OPFS_BRIDGE_COVERAGE="$coverage/opfs-worker.json" browser opfs-bridge-e2e
  LIBOPFS_BRIDGE_COVERAGE="$coverage/libopfs.json" browser libopfs-bridge-e2e
  STORAGE_PROGRESS_COVERAGE="$coverage/dialogs.json" browser storage-progress-e2e
  node tests/quality/report-storage-bridge-coverage.mjs "$coverage" --check
}

offline_play() {
  browser offline-release-e2e
  REVIEW_OUTPUT="$RUNNER_TEMP/offline-install-retry" browser offline-install-retry-e2e
}

stat_cards() {
  local checks=() check failed=0 engine
  for engine in chromium webkit; do
    ENGINES="$engine" browser stat-cards-e2e &
    checks+=("$!")
  done
  for check in "${checks[@]}"; do wait "$check" || failed=1; done
  return "$failed"
}

creature_sheets() {
  browser creature-upgrade-layout-e2e
  browser creature-inspection-landscape-e2e
  browser wog-specialist-layout-e2e
  browser creature-power-e2e
}

recruitment_sheets_in() {
  export GOONK_UI_ENGINE="$1"
  browser creature-purchase-composition-e2e
  browser recruitment-screens-regression-e2e
  browser recruitment-selection-scroll-e2e
}

recruitment_sheets() {
  local checks=() check failed=0 engine
  for engine in chromium webkit; do
    recruitment_sheets_in "$engine" &
    checks+=("$!")
  done
  for check in "${checks[@]}"; do wait "$check" || failed=1; done
  return "$failed"
}

battle_panels() {
  browser battle-accessibility-e2e
  browser battle-commander-layout-e2e
}

run_selected() {
  local failed=() name
  for name in "$@"; do
    echo "Checking journey $name"
    if timeout --kill-after=10 480 bash tests/quality/quality-journeys.sh "$name"; then
      printf 'journey-%s\n' "$name" >> "$RUNNER_TEMP/passed-checks.txt"
    else
      failed+=("$name")
    fi
  done
  if [ "${#failed[@]}" -gt 0 ]; then
    printf 'Failed journey: %s\n' "${failed[@]}" >&2
    exit 1
  fi
}

case "$1" in
  --list) printf '%s\n' "${journeys[@]}" ;;
  all) run_selected "${journeys[@]}" ;;
  --select) shift; run_selected "$@" ;;
  wog-setup) browser wog-options-stability-e2e ;;
  storage-bridges) storage_bridges ;;
  spell-reuse) browser spell-reuse-transition-e2e ;;
  weekly-recruits) REVIEW_OUTPUT="$RUNNER_TEMP/weekly-recruits-layout" browser weekly-context-rail-e2e ;;
  map-rail) browser map-rail-fit-e2e ;;
  tight-phones) browser tight-phone-layouts-e2e ;;
  cave-builder) browser cave-builder-opening-e2e ;;
  header-titles) browser header-titles-e2e ;;
  picker-layout) browser lobby-picker-layout-e2e ;;
  stat-cards) stat_cards ;;
  bounded-concealment) browser bounded-concealment-e2e ;;
  online-rail) browser online-room-rail-e2e ;;
  choice-return) browser choice-return-e2e ;;
  tap-through) browser tap-through-e2e ;;
  creature-sheets) creature_sheets ;;
  recruitment-sheets) recruitment_sheets ;;
  battle-panels) battle_panels ;;
  offline-play) offline_play ;;
  *)
    echo "Unknown journey: $1" >&2
    exit 1
    ;;
esac
