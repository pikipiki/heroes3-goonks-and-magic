import { castleNameOf } from './battle-siege-castles.mjs'
import { siegePictures } from './engine/engine-pictures.mjs'
import type { SiegeReader } from './battle-siege-reading.types.mjs'
import type { BattleCell, BattleState } from './battle-state.mjs'
import type {
  SiegeReading,
  SiegeStrengths,
} from './relief/contracts/siege.types.mjs'

const KEEP_CREST = 15
const WHOLE = 2
const GATE = 7
const PARTS = {
  lowerTower: 1,
  lowerWall: 2,
  belowGate: 3,
  aboveGate: 4,
  upperWall: 5,
  upperTower: 6,
}

function strengthOf(walls: readonly BattleCell[], part: number): number {
  const wall = walls.find(({ wallPart }) => wallPart === part)
  const strength = Number(wall?.wallState ?? WHOLE)

  return strength < 0 ? WHOLE : Math.min(WHOLE, strength)
}

function strengthsOf(
  walls: readonly BattleCell[],
  keep: number,
): SiegeStrengths {
  const lowerTower = strengthOf(walls, PARTS.lowerTower)
  const lowerWall = strengthOf(walls, PARTS.lowerWall)
  const belowGate = strengthOf(walls, PARTS.belowGate)
  const aboveGate = strengthOf(walls, PARTS.aboveGate)
  const upperWall = strengthOf(walls, PARTS.upperWall)
  const upperTower = strengthOf(walls, PARTS.upperTower)
  const gate = strengthOf(walls, GATE)

  return {
    keep,
    lowerTower,
    lowerWall,
    belowGate,
    aboveGate,
    upperWall,
    upperTower,
    gate,
  }
}

export function createSiegeReading(): SiegeReader {
  let hasCitadel = false

  function forget(): void {
    hasCitadel = false
  }

  function read(state: BattleState): SiegeReading | undefined {
    const { atlas, pieces } = siegePictures()

    if (!atlas) {
      forget()

      return undefined
    }

    const walls = state.battleCells?.filter(({ siegeWall }) => siegeWall) ?? []
    const hasCrest = pieces.some(({ index }) => index === KEEP_CREST)
    const isKeepLost = hasCitadel && !hasCrest

    hasCitadel ||= hasCrest

    const castle = castleNameOf(pieces)
    const strengths = strengthsOf(walls, isKeepLost ? 0 : WHOLE)
    const gate = walls.find(({ wallPart }) => wallPart === GATE)
    const isGateOpen = gate?.kind === 0

    return { castle, strengths, hasMoat: hasCitadel, isGateOpen }
  }

  return { forget, read }
}
