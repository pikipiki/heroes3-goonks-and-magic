const BATTLE_QUICK_PRESS_DELAY = 600
export function isBattleQuickPressAllowed(pending, time, blockedUntil) {
  return !pending && time >= blockedUntil
}
export function battleQuickPressDeadline(time) {
  return time + BATTLE_QUICK_PRESS_DELAY
}
