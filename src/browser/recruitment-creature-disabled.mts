export function recruitmentCreatureDisabled(
  canSelect: boolean,
  disabled: boolean | undefined,
): boolean | undefined {
  const creatureIsDisabled = !canSelect || disabled

  return creatureIsDisabled
}
