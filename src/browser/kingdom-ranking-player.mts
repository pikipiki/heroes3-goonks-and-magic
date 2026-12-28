export function kingdomRankingPlayer<Player extends { id: string | number }>(
  players: readonly Player[],
  playerId: string | number | undefined,
): Player | undefined {
  return players.find((player) => player.id === playerId)
}
