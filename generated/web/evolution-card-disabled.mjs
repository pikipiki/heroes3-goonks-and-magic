export function evolutionCardDisabled(canSelect, disabled) {
  if (!canSelect) {
    return true
  }
  return disabled
}
