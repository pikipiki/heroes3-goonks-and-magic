export function kingdomRankingPlayerOptions(
  players: readonly { id: string | number; name: string }[],
): { value: string | number; label: string }[] {
  return players.map((player) => ({
    value: player.id,
    label: player.name,
  }))
}
