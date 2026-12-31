import { obstacleKind } from './battle-obstacle-kinds.mjs'
import { sceneryPieces } from './battle-scenery-pieces.mjs'
import {
  battleObstacles,
  raiseBattleObstacles,
  shareBattleObstacles,
} from './engine/engine-battle-obstacles.mjs'
import type { BattleScenery } from './battle-scenery.types.mjs'
import type { BattleObstacles } from './engine/engine-battle-obstacles.types.mjs'
import type { SceneryReading } from './relief/contracts/battle.types.mjs'

function raiseStanding({ pieces }: BattleObstacles): void {
  const standing = pieces.filter((piece) => obstacleKind(piece) !== 'flat')

  raiseBattleObstacles(standing.map((piece) => piece.id))
}

export function createBattleScenery(): BattleScenery {
  let isShared = false
  let hasGivenUp = false
  let source: BattleObstacles | undefined
  let wasWide = false
  let reading: SceneryReading | undefined

  function close(): void {
    if (!isShared) {
      return
    }

    shareBattleObstacles(false)
    isShared = false
    source = undefined
    reading = undefined
  }

  function giveUp(): void {
    close()
    hasGivenUp = true
  }

  function resume(): void {
    hasGivenUp = false
  }

  function read(isWide: boolean): SceneryReading | undefined {
    if (hasGivenUp) {
      return undefined
    }

    if (!isShared) {
      isShared = true
      shareBattleObstacles(true)
    }

    const shared = battleObstacles()

    if (shared === source && isWide === wasWide) {
      return reading
    }

    if (shared && shared !== source) {
      raiseStanding(shared)
    }

    source = shared
    wasWide = isWide
    reading = undefined

    if (shared) {
      const { field, picture } = shared
      const pieces = sceneryPieces(shared, obstacleKind, isWide)

      reading = { field, pieces, picture: { picture, version: picture } }
    }

    return reading
  }

  return { read, close, giveUp, resume }
}
