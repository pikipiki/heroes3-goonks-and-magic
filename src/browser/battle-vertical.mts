import { paintBattleAction } from './battle-director.mjs'
import { battleGuidance } from './battle-guidance.mjs'
import {
  paintSiegeTargets,
  paintVerticalFortifications,
} from './battle-siege.mjs'
import type { SpriteBounds } from './battle-sprite-bounds.mjs'
import type { BattlePoint, BattleState, BattleUnit } from './battle-state.mjs'
import {
  animatedBattlePosition,
  pickVerticalUnit,
  verticalBattleGeometry,
} from './battle-vertical-geometry.mjs'
import type {
  UnitArea,
  UnitMarker,
  VerticalProjection,
} from './battle-vertical-geometry.mjs'
import { createVerticalGrid } from './battle-vertical-grid.mjs'
import {
  paintActiveStack,
  paintCounter,
  paintSelection,
  paintTargetMarkers,
} from './battle-vertical-marks.mjs'
import { paintEnemyLosses } from './ui/battle-losses.mjs'
import type { CoveredArea } from './ui/battle-losses.mjs'

export {
  animatedBattlePosition,
  pickVerticalUnit,
  verticalBattleGeometry,
} from './battle-vertical-geometry.mjs'

interface VerticalBattle extends BattleState {
  readonly animating?: boolean
}

interface BattlePlanes {
  readonly ground?: HTMLCanvasElement | null
  readonly background?: HTMLCanvasElement | null
  readonly effects?: HTMLCanvasElement | null
}

interface Pose {
  readonly bounds: SpriteBounds
  readonly from: BattlePoint
  readonly target: BattlePoint
  readonly time: number
  readonly duration: number
}

interface Sprite {
  readonly bounds: SpriteBounds
  readonly point: BattlePoint
  readonly index: number
  readonly unit: BattleUnit | undefined
}

export interface VerticalGeometry extends VerticalProjection {
  readonly units: readonly UnitArea[]
  readonly markers: readonly UnitMarker[]
  readonly pick: (point: BattlePoint) => BattleUnit | undefined
}

const grid = createVerticalGrid()
const poses = new Map<number, Pose>()
let previousBounds: readonly SpriteBounds[] | null = null
let lastTime = 0

export function resetVerticalBattle() {
  previousBounds = null
  poses.clear()
  lastTime = 0
  grid.reset()
}

const positionOf = ({ from, target, time, duration }: Pose, now: number) =>
  animatedBattlePosition(from, target, now - time, duration)

function followSprites(
  sprites: readonly SpriteBounds[],
  ids: ReadonlyMap<number, number>,
  now: number,
) {
  if (sprites === previousBounds) return
  const present = new Set(sprites.map((bounds) => bounds.stackId))
  for (const stackId of poses.keys())
    if (!present.has(stackId)) poses.delete(stackId)
  const duration = Math.max(25, Math.min(100, now - lastTime || 50))
  for (const bounds of sprites) {
    if (bounds.w <= 0 || bounds.h <= 0 || !ids.has(bounds.stackId)) continue
    const known = poses.get(bounds.stackId)
    const target = { x: bounds.renderX, y: bounds.renderY }
    const from = known ? positionOf(known, now) : target
    poses.set(bounds.stackId, { bounds, from, target, time: now, duration })
  }
  previousBounds = sprites
  lastTime = now
}

function shownSprites(
  { battleUnits }: BattleState,
  ids: ReadonlyMap<number, number>,
  project: VerticalProjection['project'],
  now: number,
): Sprite[] {
  const units = new Map((battleUnits || []).map((unit) => [unit.stackId, unit]))
  return [...poses.values()]
    .flatMap((pose) => {
      const { bounds } = pose
      const index = ids.get(bounds.stackId)
      if (index === undefined) return []
      const point = project(positionOf(pose, now))
      return [{ bounds, index, point, unit: units.get(bounds.stackId) }]
    })
    .sort((first, second) => first.point.y - second.point.y)
}

function paintBackdrop(
  ctx: CanvasRenderingContext2D,
  backdrop: HTMLCanvasElement,
  width: number,
  height: number,
) {
  const ratio = Math.max(width / backdrop.width, height / backdrop.height)
  const shownWidth = backdrop.width * ratio
  const shownHeight = backdrop.height * ratio
  ctx.drawImage(
    backdrop,
    (width - shownWidth) / 2,
    (height - shownHeight) / 2,
    shownWidth,
    shownHeight,
  )
}

function paintPlane(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  { scale, left, top }: VerticalProjection,
) {
  ctx.save()
  ctx.transform(0, -scale, scale, 0, left - 66 * scale, top + 800 * scale)
  ctx.drawImage(image, 0, 0, 800, 600)
  ctx.restore()
}

function paintSprite(
  ctx: CanvasRenderingContext2D,
  atlas: CanvasImageSource,
  { bounds, point, index }: Sprite,
  scale: number,
) {
  const size = (Math.max(bounds.w, bounds.h) * scale * 112) / 110
  const centerX = point.x + (bounds.x + bounds.w / 2 - bounds.renderX) * scale
  const centerY = point.y + (bounds.y + bounds.h / 2 - bounds.renderY) * scale
  ctx.drawImage(
    atlas,
    (index % 8) * 128 + 8,
    Math.floor(index / 8) * 128 + 8,
    112,
    112,
    centerX - size / 2,
    centerY - size / 2,
    size,
    size,
  )
  return {
    left: centerX - (bounds.w * scale) / 2,
    right: centerX + (bounds.w * scale) / 2,
    top: centerY - (bounds.h * scale) / 2,
    bottom: centerY + (bounds.h * scale) / 2,
  }
}

function paintSprites(
  ctx: CanvasRenderingContext2D,
  atlas: CanvasImageSource,
  sprites: readonly Sprite[],
  activeStack: number | undefined,
  scale: number,
) {
  const areas: UnitArea[] = []
  for (const sprite of sprites) {
    const { unit, point } = sprite
    const area = paintSprite(ctx, atlas, sprite, scale)
    if (!unit) continue
    areas.push({ unit, ...area })
    if (unit.stackId === activeStack) paintActiveStack(ctx, point, scale)
  }
  return areas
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
  const geometry = verticalBattleGeometry(width, height)
  const { scale, project } = geometry
  const field = {
    project,
    scale,
    dx: 0,
    dy: 0,
    w: width / scale,
    h: height / scale,
  }
  const guidance = battleGuidance(state)
  ctx.save()
  ctx.fillStyle = '#26351b'
  ctx.fillRect(0, 0, width, height)
  if (planes.background) paintBackdrop(ctx, planes.background, width, height)
  paintPlane(ctx, planes.ground, geometry)
  paintVerticalFortifications(
    ctx,
    state,
    project,
    scale,
    globalThis.window?.goonkSiegeAtlas,
    globalThis.window?.goonkSiegePieces || [],
  )
  grid.paint(ctx, width, height, state, project)
  paintSelection(ctx, state, selected, project)
  const sprites = shownSprites(state, ids, project, now)
  const units = paintSprites(ctx, atlas, sprites, state.activeStack, scale)
  if (planes.effects) paintPlane(ctx, planes.effects, geometry)
  paintBattleAction(ctx, tracking, field)
  const markers = paintTargetMarkers(ctx, guidance, geometry)
  paintSiegeTargets(ctx, state, project)
  const counters = sprites.flatMap(({ unit, point }) =>
    unit
      ? [
          paintCounter(
            ctx,
            unit,
            state.animating ? point : project(unit),
            width,
            height,
          ),
        ]
      : [],
  )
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
