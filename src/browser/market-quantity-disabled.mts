export function marketQuantityDisabled(
  busy: boolean,
  canChange: boolean,
): boolean {
  return busy || !canChange
}
