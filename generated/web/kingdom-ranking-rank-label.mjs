export function kingdomRankingRankLabel(known, rank, unknownLabel) {
  if (known === false) {
    return unknownLabel
  }
  return rank
}
