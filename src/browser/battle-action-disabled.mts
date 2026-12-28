export function battleActionDisabled(
  hasAction: boolean,
  enabled: boolean | undefined,
): boolean {
  return !hasAction || !enabled
}
