import { obstacleKind } from './battle-obstacle-kinds.mjs'
import { sceneryPieces } from './battle-scenery-pieces.mjs'
import {
  battleObstacles,
  raiseBattleObstacles,
  shareBattleObstacles,
} from './engine/engine-battle-obstacles.mjs'
function raiseStanding({ pieces }) {
  const standing = pieces.filter((piece) => obstacleKind(piece) !== 'flat')
  raiseBattleObstacles(standing.map((piece) => piece.id))
}
export function createBattleScenery() {
  let isShared = false
  let hasGivenUp = false
  let source
  let reading
  function close() {
    if (!isShared) {
      return
    }
    shareBattleObstacles(false)
    isShared = false
    source = undefined
    reading = undefined
  }
  function giveUp() {
    close()
    hasGivenUp = true
  }
  function resume() {
    hasGivenUp = false
  }
  function read() {
    if (hasGivenUp) {
      return undefined
    }
    if (!isShared) {
      isShared = true
      shareBattleObstacles(true)
    }
    const shared = battleObstacles()
    if (shared === source) {
      return reading
    }
    source = shared
    reading = undefined
    if (shared) {
      raiseStanding(shared)
      const { field, picture } = shared
      const pieces = sceneryPieces(shared, obstacleKind)
      reading = { field, pieces, picture: { picture, version: picture } }
    }
    return reading
  }
  return { read, close, giveUp, resume }
}
