const GAME_PAGE = './game.html'

export function hostedGameLocation(current: URL): URL {
  const gameLocation = new URL(GAME_PAGE, current.href)
  gameLocation.search = current.search
  gameLocation.hash = current.hash

  return gameLocation
}
