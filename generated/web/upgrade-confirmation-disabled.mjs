export function upgradeConfirmationDisabled(hasConfirm, canUpgrade, rowCount) {
  if (!hasConfirm || !canUpgrade) {
    return true
  }
  return !rowCount
}
