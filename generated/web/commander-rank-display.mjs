export function commanderRankDisplay(rank, maximumRank) {
  const baseRank = rank ?? 0
  return Math.min(baseRank, maximumRank)
}
