import { createSecondTap } from './battle-second-tap.mjs'
import { paintBattleAction } from './battle-director.mjs'
import { createBattleWounds } from './battle-wounds.mjs'
import { battleGuidance } from './battle-guidance.mjs'
import { battleRelief } from './shown-battle-relief.mjs'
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
import { paintWounds } from './ui/battle-wound-labels.mjs'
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
import type {
  FieldView,
  PaintedField,
  PlacedField,
  ReliefField,
  VerticalBattle,
  VerticalGeometry,
} from './battle-vertical.types.mjs'
import type { BattlePlacement } from './relief/contracts/battle.types.mjs'
import type { CoveredArea } from './ui/battle-losses.mjs'

export {
  animatedBattlePosition,
  pickVerticalUnit,
  verticalBattleGeometry,
} from './battle-vertical-geometry.mjs'

export type { VerticalGeometry } from './battle-vertical.types.mjs'

const grid = createVerticalGrid()
const wounds = createBattleWounds()
const secondTap = createSecondTap()

export function resetVerticalBattle() {
  forgetSprites()
  grid.reset()
  battleRelief.warm()
  wounds.forget()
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
  brush: CanvasRenderingContext2D,
  { areas }: BattlePlacement,
  { battleUnits }: BattleState,
  { width, height }: ShownSize,
): UnitArea[] {
  const units = new Map(
    battleUnits?.map((unit) => [String(unit.stackId), unit]),
  )
  brush.clearRect(0, 0, width, height)

  return areas.flatMap(({ name, isHidden, ...area }) => {
    const unit = units.get(name)
    const isAcross = area.right > 0 && area.left < width
    const isUpright = area.bottom > 0 && area.top < height
    const isInSight = isAcross && isUpright && !isHidden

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
  brush: CanvasRenderingContext2D,
  sprites: readonly Sprite[],
  project: VerticalProjection['project'] | undefined,
  { width, height }: ShownSize,
): CoveredArea[] {
  return sprites.flatMap(({ unit, point }) =>
    unit
      ? [paintCounter(brush, unit, project?.(unit) ?? point, width, height)]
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

function placeOnField(
  brush: CanvasRenderingContext2D,
  size: ShownSize,
  { state, selected, pictures, tracking, isWide, isClose }: FieldView,
): PlacedField | undefined {
  const { planes, atlas, cells, bounds } = pictures
  const hasField = planes?.ground && atlas && cells

  if (!hasField || !bounds?.length) {
    return undefined
  }

  const moment = performance.now()

  followSprites(bounds, cells, moment)
  const placed = placeSprites(state, cells, moment)
  const frame = battleRelief.follow({
    ...size,
    scene: brush.canvas,
    state,
    selected,
    planes,
    atlas,
    atlasVersion: bounds,
    sprites: placed,
    isActing: state.battleCamera?.active === true,
    action: tracking,
    fighting: fightingStacks(state, tracking),
    isWide,
    isClose,
  })

  return { placed, frame }
}

function paintLabels(
  brush: CanvasRenderingContext2D,
  { width, height }: ShownSize,
  { state, tracking }: Pick<FieldView, 'state' | 'tracking'>,
  { geometry, sprites, units, isMoving }: PaintedField,
): VerticalGeometry {
  const { scale, project } = geometry
  const field = {
    project,
    scale,
    dx: 0,
    dy: 0,
    w: width / scale,
    h: height / scale,
  }

  paintBattleAction(brush, tracking, field)
  const markers = paintTargetMarkers(brush, battleGuidance(state), geometry)
  paintSiegeTargets(brush, state, project)
  const counters = paintCounters(
    brush,
    sprites,
    isMoving ? undefined : project,
    {
      width,
      height,
    },
  )
  paintEnemyLosses(brush, state, field, {
    occlusion: coveredAreas(units, counters, markers),
    counters,
  })

  return {
    ...geometry,
    units,
    markers,
    pick: (point) => pickVerticalUnit(point, units, markers),
  }
}

function paintReliefLabels(
  brush: CanvasRenderingContext2D,
  size: ShownSize,
  view: Pick<FieldView, 'state' | 'tracking'>,
  { placed, placement }: ReliefField,
): VerticalGeometry {
  brush.save()
  const units = clearForRelief(brush, placement, view.state, size)
  const projected = projectSprites(placed, placement.project)
  const sprites = spritesInSight(projected, units)
  const geometry = paintLabels(brush, size, view, {
    geometry: placement,
    sprites,
    units,
    isMoving: true,
  })
  const shownWounds = wounds.follow(view.state, performance.now())

  paintWounds(brush, shownWounds, { ...geometry, width: size.width })
  brush.restore()

  function pick(point: BattlePoint): BattleUnit | undefined {
    return secondTap(point) ?? geometry.pick(point)
  }

  return { ...geometry, pick }
}

export function wantsReliefBattle(): boolean {
  return battleRelief.isWanted()
}

export function paintWideBattle(
  brush: CanvasRenderingContext2D,
  size: ShownSize,
  view: Omit<FieldView, 'isWide'>,
): VerticalGeometry | undefined {
  const field = placeOnField(brush, size, { ...view, isWide: true })

  brush.clearRect(0, 0, size.width, size.height)

  if (field?.frame.view !== 'relief') {
    return undefined
  }

  const { placed, frame } = field
  const { placement } = frame

  return paintReliefLabels(brush, size, view, { placed, placement })
}

export function paintVerticalBattle(
  brush: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: VerticalBattle,
  selected?: BattlePoint | null,
  planes?: BattlePlanes | null,
  atlas?: CanvasImageSource | null,
  cells?: ReadonlyMap<number, number> | null,
  bounds?: readonly SpriteBounds[] | null,
  tracking?: FieldView['tracking'],
): VerticalGeometry | null {
  const size = { width, height }
  const pictures = { planes, atlas, cells, bounds }
  const view = {
    state,
    selected,
    pictures,
    tracking,
    isWide: false,
    isClose: false,
  }
  const field = placeOnField(brush, size, view)

  if (!field || !planes?.ground || !atlas) {
    return null
  }

  const flat = verticalBattleGeometry(width, height)
  const { placed, frame } = field

  if (frame.view === 'loading') {
    return waitingGeometry(flat)
  }

  if (frame.view === 'relief') {
    const { placement } = frame

    return paintReliefLabels(brush, size, view, { placed, placement })
  }

  const sprites = projectSprites(placed, flat.project)
  brush.save()
  const units = paintFlatBattle(brush, size, flat, {
    state,
    selected,
    planes,
    ground: planes.ground,
    atlas,
    sprites,
    grid,
  })
  const geometry = paintLabels(brush, size, view, {
    geometry: flat,
    sprites,
    units,
    isMoving: state.animating === true,
  })
  brush.restore()

  return geometry
}
