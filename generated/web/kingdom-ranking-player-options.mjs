export function kingdomRankingPlayerOptions(players) {
  return players.map((player) => ({
    value: player.id,
    label: player.name,
  }))
}
