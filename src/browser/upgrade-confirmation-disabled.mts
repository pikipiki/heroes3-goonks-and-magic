export function upgradeConfirmationDisabled(
  hasConfirm: boolean,
  canUpgrade: boolean,
  rowCount: number,
): boolean {
  if (!hasConfirm || !canUpgrade) {
    return true
  }

  return !rowCount
}
