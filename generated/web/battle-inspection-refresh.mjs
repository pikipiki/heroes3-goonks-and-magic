export function battleInspectionKey(language, enabled, units) {
  return JSON.stringify([language, enabled, units])
}
export function shouldRefreshBattleInspection(previousKey, nextKey, refresh) {
  return previousKey !== nextKey || !refresh
}
