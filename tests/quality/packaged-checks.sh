#!/usr/bin/env bash
set -euo pipefail
list_only=no
if [ "$1" = --list ]; then
  list_only=yes
  shift
fi
parts=" $* "
selected="|${PACKAGED_CHECKS:-}|"
failed_checks=()

start_server() {
  node work/browser-tests/static-server.mjs &
  server_pid=$!
  trap 'kill "$server_pid" 2>/dev/null || true' EXIT
  curl --retry 5 --retry-connrefused --retry-delay 1 --fail --silent --show-error "$GOONK_TEST_ORIGIN/engine-build.json" |
    cmp - "$GOONK_TEST_SITE_ROOT/engine-build.json"
  mkdir -p "$RUNNER_TEMP/hero-army-details-native"
}

run_check() {
  local part="$1" check_name="$2" started="$SECONDS"
  shift 2
  if [[ "$parts" != *" $part "* ]]; then return 0; fi
  if [[ "$selected" != "||" && "$selected" != *"|$check_name|"* ]]; then return 0; fi
  if [ "$list_only" = yes ]; then
    printf '%s\n' "$check_name"
    return 0
  fi
  printf 'Checking %s\n' "$check_name"
  if "$@"; then
    printf '%s\n' "$check_name" >> "$RUNNER_TEMP/passed-checks.txt"
  else
    failed_checks+=("$check_name")
  fi
  printf '%s\t%s\n' "$((SECONDS - started))" "$check_name" >> "$RUNNER_TEMP/packaged-check-durations.tsv"
}

browser_check() {
  local part="$1" check_name="$2" script="$3"
  shift 3
  run_check "$part" "$check_name" env "$@" node work/browser-tests/retry-browser-crash.mts "work/browser-tests/$script.mjs"
}

if [ "$list_only" = no ]; then start_server; fi
RUNNER_TEMP="${RUNNER_TEMP:-}"
TEMPORARY_BOOT_REFERENCE="${TEMPORARY_BOOT_REFERENCE:-}"
GOONK_TEST_SITE_ROOT="${GOONK_TEST_SITE_ROOT:-}"
run_check 3 "startup images" bash tests/quality/visual-reference.sh --compare tests/quality/compare-temporary-boot.mjs "$TEMPORARY_BOOT_REFERENCE" "$GOONK_TEST_SITE_ROOT" "$RUNNER_TEMP/goonk-temporary-boot-comparison"
browser_check 3 "main menu launch in both browsers" menu-launch-e2e
browser_check 3 "localized hosting fallback in both browsers" ui-hosting-fallback-e2e
browser_check 2 "persistent installation and session recovery on chromium" session-recovery-e2e UI_ENGINE=chromium UI_LANGUAGE=fr RECOVERY_CAPTURE_DIR="$RUNNER_TEMP/session-recovery-native/chromium"
browser_check 2 "persistent installation and session recovery on webkit" session-recovery-e2e UI_ENGINE=webkit UI_LANGUAGE=en UI_ORIENTATION=landscape RECOVERY_CAPTURE_DIR="$RUNNER_TEMP/session-recovery-native/webkit"
browser_check 2 "tavern army details on chromium" tavern-army-details-native-e2e TEST_BROWSER=chromium UI_LANGUAGE=fr
browser_check 3 "tavern army details on webkit" tavern-army-details-native-e2e TEST_BROWSER=webkit UI_LANGUAGE=en
browser_check 2 "hero army details on chromium" hero-army-details-native-e2e BROWSER=chromium UI_LANGUAGE=en UI_CAPTURE_DIR="$RUNNER_TEMP/hero-army-details-native"
browser_check 3 "hero army details on webkit" hero-army-details-native-e2e BROWSER=webkit UI_LANGUAGE=fr UI_CAPTURE_DIR="$RUNNER_TEMP/hero-army-details-native"
browser_check 2 "hero spellbook on chromium" hero-spellbook-native-e2e TEST_BROWSER=chromium UI_LANGUAGE=fr
browser_check 3 "hero spellbook on webkit" hero-spellbook-native-e2e TEST_BROWSER=webkit UI_LANGUAGE=en
browser_check 2 "town construction on chromium" town-construction-native-e2e BROWSER=chromium
browser_check 3 "town construction on webkit" town-construction-native-e2e BROWSER=webkit
browser_check 1 "battle target selection on chromium" battle-target-picker-native-e2e BROWSER=chromium
browser_check 3 "battle target selection on webkit" battle-target-picker-native-e2e BROWSER=webkit
browser_check 1 "Adibou animation and recruitment on chromium" adibou-native-e2e ADIBOU_BROWSER=chromium ADIBOU_LANGUAGE=fr ADIBOU_OUTPUT="$RUNNER_TEMP/adibou-native/chromium"
browser_check 2 "Adibou animation and recruitment on webkit" adibou-native-e2e ADIBOU_BROWSER=webkit ADIBOU_LANGUAGE=en ADIBOU_OUTPUT="$RUNNER_TEMP/adibou-native/webkit"
browser_check 1 "town army transfer on chromium" town-army-transfer-packaged-e2e ARMY_BROWSER=chromium ARMY_LANGUAGE=fr
browser_check 3 "town army transfer on webkit" town-army-transfer-packaged-e2e ARMY_BROWSER=webkit ARMY_LANGUAGE=en
browser_check 1 "army upgrades on chromium" army-upgrades-native-e2e TEST_BROWSER=chromium ARMY_UPGRADE_OUTPUT="$RUNNER_TEMP/army-upgrade-native"
browser_check 3 "army upgrades on webkit" army-upgrades-native-e2e TEST_BROWSER=webkit ARMY_UPGRADE_OUTPUT="$RUNNER_TEMP/army-upgrade-native"
browser_check 1 "troop deployment on chromium" troop-deployment-native-e2e TEST_BROWSER=chromium UI_LANGUAGE=fr TROOP_DEPLOYMENT_OUTPUT="$RUNNER_TEMP/troop-deployment-native"
browser_check 3 "troop deployment on webkit" troop-deployment-native-e2e TEST_BROWSER=webkit UI_LANGUAGE=en TROOP_DEPLOYMENT_OUTPUT="$RUNNER_TEMP/troop-deployment-native"
browser_check 2 "troop equipment on chromium" troop-equipment-native-e2e TEST_BROWSER=chromium UI_LANGUAGE=fr TROOP_EQUIPMENT_OUTPUT="$RUNNER_TEMP/troop-equipment-native"
browser_check 2 "troop equipment on webkit" troop-equipment-native-e2e TEST_BROWSER=webkit UI_LANGUAGE=en TROOP_EQUIPMENT_OUTPUT="$RUNNER_TEMP/troop-equipment-native"
browser_check 1 "battle performance budget on chromium" battle-performance-native-e2e BATTLE_CPU_THROTTLING=2 BATTLE_PERFORMANCE_REPORT="$RUNNER_TEMP/battle-performance.json"
browser_check classic "classic WoG and ERA gameplay" wog-four-lots-classic-native-e2e
for list in tests/quality/engine-journeys/*.txt; do
  while IFS='|' read -r check_name script settings <&3; do
    browser_check "$(basename "$list" .txt)" "$check_name" "$script" $settings
  done 3< "$list"
done
if [ "${#failed_checks[@]}" -gt 0 ]; then
  printf 'Failed packaged check: %s\n' "${failed_checks[@]}"
  exit 1
fi
