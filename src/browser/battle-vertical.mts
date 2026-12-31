import { paintBattleAction } from './battle-director.mjs'
import { battleGuidance } from './battle-guidance.mjs'
import { createBattleRelief } from './battle-relief.mjs'
import { paintSiegeTargets } from './battle-siege.mjs'
import { paintFlatBattle } from './battle-vertical-flat.mjs'
import {
  pickVerticalUnit,
  verticalBattleGeometry,
} from './battle-vertical-geometry.mjs'
import {
  followSprites,
  forgetSprites,
  placeSprites,
  projectSprites,
} from './battle-vertical-sprites.mjs'
import { createVerticalGrid } from './battle-vertical-grid.mjs'
import { paintCounter, paintTargetMarkers } from './battle-vertical-marks.mjs'
import { paintEnemyLosses } from './ui/battle-losses.mjs'

import type { BattlePlanes } from './engine/engine-pictures.mjs'
import type { ShownSize } from './battle-vertical-flat.types.mjs'
import type { SpriteBounds } from './battle-sprite-bounds.mjs'
import type { BattlePoint, BattleState, BattleUnit } from './battle-state.mjs'
import type {
  UnitArea,
  UnitMarker,
  VerticalProjection,
} from './battle-vertical-geometry.mjs'
import type { Sprite } from './battle-vertical-sprites.types.mjs'
import type { BattlePlacement } from './relief/contracts/battle.types.mjs'
import type { CoveredArea } from './ui/battle-losses.mjs'

export {
  animatedBattlePosition,
  pickVerticalUnit,
  verticalBattleGeometry,
} from './battle-vertical-geometry.mjs'

interface VerticalBattle extends BattleState {
  readonly animating?: boolean
}

export interface VerticalGeometry extends VerticalProjection {
  readonly units: readonly UnitArea[]
  readonly markers: readonly UnitMarker[]
  readonly pick: (point: BattlePoint) => BattleUnit | undefined
}

const grid = createVerticalGrid()
const battleRelief = createBattleRelief()

export function resetVerticalBattle() {
  forgetSprites()
  grid.reset()
  battleRelief.warm()
}

const coveredAreas = (
  units: readonly UnitArea[],
  counters: readonly CoveredArea[],
  markers: readonly UnitMarker[],
): CoveredArea[] => [
  ...units.map(({ unit, left, right, top, bottom }) => ({
    stackId: unit.stackId,
    kind: 'sprite',
    x: left,
    y: top,
    w: right - left,
    h: bottom - top,
  })),
  ...counters,
  ...markers.map((marker) => ({
    stackId: marker.unit.stackId,
    kind: 'marker',
    x: marker.x - marker.r,
    y: marker.y - marker.r,
    w: 2 * marker.r,
    h: 2 * marker.r,
  })),
]

function clearForRelief(
  ctx: CanvasRenderingContext2D,
  { areas }: BattlePlacement,
  { battleUnits }: BattleState,
  { width, height }: ShownSize,
): UnitArea[] {
  const units = new Map(
    battleUnits?.map((unit) => [String(unit.stackId), unit]),
  )
  ctx.clearRect(0, 0, width, height)

  return areas.flatMap(({ name, ...area }) => {
    const unit = units.get(name)
    const isAcross = area.right > 0 && area.left < width
    const isUpright = area.bottom > 0 && area.top < height
    const isInSight = isAcross && isUpright

    return unit && isInSight ? [{ unit, ...area }] : []
  })
}

function fightingStacks(
  { activeStack }: BattleState,
  action: Parameters<typeof paintBattleAction>[1],
) {
  const targets = action?.targets?.map(({ stackId }) => stackId) ?? []

  return [activeStack, action?.actor?.stackId, ...targets]
}

function spritesInSight(
  sprites: readonly Sprite[],
  units: readonly UnitArea[],
): readonly Sprite[] {
  const inSight = new Set(units.map(({ unit }) => unit.stackId))

  return sprites.filter(({ unit }) => unit && inSight.has(unit.stackId))
}

function paintCounters(
  ctx: CanvasRenderingContext2D,
  sprites: readonly Sprite[],
  project: VerticalProjection['project'] | undefined,
  { width, height }: ShownSize,
): CoveredArea[] {
  return sprites.flatMap(({ unit, point }) =>
    unit
      ? [paintCounter(ctx, unit, project?.(unit) ?? point, width, height)]
      : [],
  )
}

function pickNothing(): undefined {
  return undefined
}

function waitingGeometry(geometry: VerticalProjection): VerticalGeometry {
  const empty = { units: [], markers: [], pick: pickNothing }

  return { ...geometry, ...empty }
}

export function paintVerticalBattle(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: VerticalBattle,
  selected?: BattlePoint | null,
  planes?: BattlePlanes | null,
  atlas?: CanvasImageSource | null,
  ids?: ReadonlyMap<number, number> | null,
  bounds?: readonly SpriteBounds[] | null,
  tracking?: Parameters<typeof paintBattleAction>[1],
): VerticalGeometry | null {
  if (!planes?.ground || !atlas || !ids || !bounds?.length) return null

  const now = performance.now()
  followSprites(bounds, ids, now)
  const flat = verticalBattleGeometry(width, height)
  const placed = placeSprites(state, ids, now)
  const relief = battleRelief.follow({
    scene: ctx.canvas,
    width,
    height,
    state,
    selected,
    planes,
    atlas,
    atlasVersion: bounds,
    sprites: placed,
    isActing: state.battleCamera?.active === true,
    fighting: fightingStacks(state, tracking),
  })
  if (relief.view === 'loading') return waitingGeometry(flat)

  const geometry = relief.view === 'relief' ? relief.placement : flat
  const { scale, project } = geometry
  const sprites = projectSprites(placed, project)
  const field = {
    project,
    scale,
    dx: 0,
    dy: 0,
    w: width / scale,
    h: height / scale,
  }
  const guidance = battleGuidance(state)
  const isMoving = state.animating || relief.view === 'relief'
  ctx.save()
  const units =
    relief.view === 'relief'
      ? clearForRelief(ctx, relief.placement, state, { width, height })
      : paintFlatBattle(ctx, { width, height }, flat, {
          state,
          selected,
          planes,
          ground: planes.ground,
          atlas,
          sprites,
          grid,
        })

  paintBattleAction(ctx, tracking, field)
  const markers = paintTargetMarkers(ctx, guidance, geometry)
  paintSiegeTargets(ctx, state, project)
  const counted =
    relief.view === 'relief' ? spritesInSight(sprites, units) : sprites
  const counters = paintCounters(ctx, counted, isMoving ? undefined : project, {
    width,
    height,
  })
  paintEnemyLosses(ctx, state, field, {
    occlusion: coveredAreas(units, counters, markers),
    counters,
  })
  ctx.restore()

  return {
    ...geometry,
    units,
    markers,
    pick: (point) => pickVerticalUnit(point, units, markers),
  }
}
