import { battlePixels } from './engine/engine-pictures.mjs'
import { gameDate } from './game-calendar.mjs'
import type {
  BattleReliefPictures,
  BattleReliefSprite,
  BattleReliefView,
} from './battle-relief.types.mjs'
import type {
  BattleTroop,
  LivePicture,
} from './relief/contracts/battle.types.mjs'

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

export function battlePicturesOf({
  state,
  planes,
  atlas,
  atlasVersion,
}: BattleReliefView): BattleReliefPictures | undefined {
  const { ground, background, effects, version } = planes
  const isSiege = state.battleCells?.some(({ siegeWall }) => siegeWall) ?? false

  if (!ground || !background) {
    return undefined
  }

  if (isSiege || !(atlas instanceof HTMLCanvasElement)) {
    return undefined
  }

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
  }
}

export function weekdayOf({ state }: BattleReliefView): number {
  return gameDate(state.day)?.weekday ?? MIDWEEK
}
