import { landKindOf } from './battle-land-kinds.mjs'
import { battlePixels } from './engine/engine-pictures.mjs'
import { gameDate } from './game-calendar.mjs'
import type { BattleCell } from './battle-state.mjs'
import type {
  BattleReliefPictures,
  BattleReliefSprite,
  BattleReliefView,
} from './battle-relief.types.mjs'
import type {
  BattleTroop,
  LivePicture,
} from './relief/contracts/battle.types.mjs'
import type { SiegeReading } from './relief/contracts/siege.types.mjs'

const MIDWEEK = 3
const TILES_PER_ROW = 8
const TILE = 128

export function troopOf({
  bounds,
  place,
  index,
}: BattleReliefSprite): BattleTroop {
  const { stackId, x: left, y: upper, w: width, h: height } = bounds
  const name = String(stackId)
  const area = {
    x: left - bounds.renderX,
    y: upper - bounds.renderY,
    w: width,
    h: height,
  }
  const column = index % TILES_PER_ROW
  const line = Math.floor(index / TILES_PER_ROW)
  const tile = { x: column * TILE, y: line * TILE }

  return { name, foot: place, area, tile }
}

function liveCanvas(picture: HTMLCanvasElement, version: unknown): LivePicture {
  const freshest = battlePixels(picture) ?? picture

  return { picture: freshest, version }
}

function lacksWalls(
  battleCells: readonly BattleCell[],
  siege: SiegeReading | undefined,
): boolean {
  return !siege && battleCells.some(({ siegeWall }) => siegeWall)
}

export function battlePicturesOf(
  { state, planes, atlas, atlasVersion }: BattleReliefView,
  siege: SiegeReading | undefined,
): BattleReliefPictures | undefined {
  const { ground, background, effects, version } = planes

  if (lacksWalls(state.battleCells ?? [], siege)) {
    return undefined
  }

  if (!ground || !background) {
    return undefined
  }

  if (!(atlas instanceof HTMLCanvasElement)) {
    return undefined
  }

  const weekday = gameDate(state.day)?.weekday ?? MIDWEEK
  const land = landKindOf()
  const landscape = liveCanvas(background, background)
  const obstacles = liveCanvas(ground, version)
  const creatures = liveCanvas(atlas, atlasVersion)
  const shownEffects = effects ? liveCanvas(effects, version) : undefined
  const effectPixels = effects ? battlePixels(effects) : undefined

  return {
    landscape,
    obstacles,
    creatures,
    effects: shownEffects,
    effectPixels,
    siege,
    weekday,
    land,
  }
}
