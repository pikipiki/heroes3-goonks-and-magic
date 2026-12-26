export function commanderRankDisplay(
  rank: number | undefined,
  maximumRank: number,
): number {
  const baseRank = rank ?? 0

  return Math.min(baseRank, maximumRank)
}
