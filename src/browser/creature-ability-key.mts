export function creatureAbilityKey(
  identifier: string | number | null | undefined,
  index: number,
): string | number {
  const abilityKey = identifier ?? index

  return abilityKey
}
