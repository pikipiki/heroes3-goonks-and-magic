export function battleInspectionKey(
  language: string,
  enabled: boolean,
  units: readonly unknown[],
): string | undefined {
  return JSON.stringify([language, enabled, units])
}

export function shouldRefreshBattleInspection(
  previousKey: string | null | undefined,
  nextKey: string,
  refresh: boolean,
): boolean {
  return previousKey !== nextKey || !refresh
}
