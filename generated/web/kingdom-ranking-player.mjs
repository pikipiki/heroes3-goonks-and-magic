export function kingdomRankingPlayer(players, playerId) {
  return players.find((player) => player.id === playerId)
}
