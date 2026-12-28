const BATTLE_QUICK_PRESS_DELAY = 600

export function isBattleQuickPressAllowed(
  pending: boolean,
  time: number,
  blockedUntil: number,
): boolean {
  return !pending && time >= blockedUntil
}

export function battleQuickPressDeadline(time: number): number {
  return time + BATTLE_QUICK_PRESS_DELAY
}
