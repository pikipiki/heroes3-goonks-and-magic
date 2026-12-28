export function evolutionCardDisabled(
  canSelect: boolean,
  disabled: boolean | undefined,
): boolean | undefined {
  if (!canSelect) {
    return true
  }

  return disabled
}
