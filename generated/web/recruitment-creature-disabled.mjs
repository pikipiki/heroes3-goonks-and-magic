export function recruitmentCreatureDisabled(canSelect, disabled) {
  const creatureIsDisabled = !canSelect || disabled
  return creatureIsDisabled
}
