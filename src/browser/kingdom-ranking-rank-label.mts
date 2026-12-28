export function kingdomRankingRankLabel(
  known: boolean | undefined,
  rank: number,
  unknownLabel: string,
): number | string {
  if (known === false) {
    return unknownLabel
  }

  return rank
}
