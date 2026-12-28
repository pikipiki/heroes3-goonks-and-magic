export function evolutionDisplayTier(
  tier: number | null | undefined,
  index: number,
): number {
  return tier ?? index + 1
}
