export function marketQuantityDisabled(busy, canChange) {
  return busy || !canChange
}
