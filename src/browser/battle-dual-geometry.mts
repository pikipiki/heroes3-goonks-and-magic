import { NATIVE_BATTLE_REGION, fitNativeBattle } from './battle-scene.mjs'
import type { BattlePoint, BattleUnit } from './battle-state.mjs'
import { fitRegion, scenePoint } from './mobile-layout.mjs'
import type { FittedLayout } from './mobile-layout.mjs'

export interface PortraitSplit {
  readonly overview: number
  readonly detail: number
}

interface FramedArea {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

const clamp = (value: number, lowest: number, highest: number) =>
  Math.max(lowest, Math.min(highest, value))

function framedArea(points: readonly BattlePoint[]): FramedArea | null {
  const framed = points.filter(
    (point) => Number.isFinite(point.x) && Number.isFinite(point.y),
  )
  if (framed.length < 2) return null

  const across = framed.map((point) => point.x)
  const down = framed.map((point) => point.y)

  return {
    left: Math.max(0, Math.min(...across) - 60),
    right: Math.min(800, Math.max(...across) + 60),
    top: Math.max(0, Math.min(...down) - 96),
    bottom: Math.min(555, Math.max(...down) + 24),
  }
}

export function fitBattleDetail(
  width: number,
  height: number,
  focus?: BattlePoint | null,
  points: readonly BattlePoint[] = [],
  scaleOverride: number | null = null,
): FittedLayout {
  const base = Math.min(width / 800, height / 555)
  const normal = Math.max(1, width / 800, height / 555)
  const area = framedArea(points)
  const limit = area
    ? Math.min(
        normal,
        width / (area.right - area.left),
        height / (area.bottom - area.top),
      )
    : normal
  const scale = Math.max(base, Math.min(scaleOverride ?? limit, limit))
  const layout = {
    ...fitRegion(width, height, NATIVE_BATTLE_REGION, scale / base, focus),
    scale,
  }
  if (!area) return layout

  return {
    ...layout,
    x: clamp(
      layout.x,
      Math.max(0, area.right - layout.w),
      Math.min(800 - layout.w, area.left),
    ),
    y: clamp(
      layout.y,
      Math.max(0, area.bottom - layout.h),
      Math.min(555 - layout.h, area.top),
    ),
  }
}

export function battleOverviewPoint(
  viewX: number,
  viewY: number,
  width: number,
  height: number,
  clampToField = false,
): BattlePoint | null {
  const layout = fitNativeBattle(width, height, null, 'whole')
  if (!clampToField) return scenePoint(viewX, viewY, layout)

  const { dx: left, dy: top, scale } = layout

  return scenePoint(
    clamp(viewX, left, left + layout.w * scale),
    clamp(viewY, top, top + layout.h * scale),
    layout,
  )
}

export function overviewCreature(
  point: BattlePoint | null | undefined,
  units: readonly BattleUnit[] | null | undefined,
  scale: number,
): BattleUnit | null {
  if (!point) return null

  const [nearest] = (units || [])
    .map((unit) => ({
      unit,
      distance: Math.hypot(
        (unit.x - point.x) * scale,
        (unit.y - 30 - point.y) * scale,
      ),
    }))
    .filter(({ distance }) => distance <= Math.max(12, 36 * scale))
    .sort((first, second) => first.distance - second.distance)

  return nearest?.unit ?? null
}

export function portraitBattleSplit(
  width: number,
  height: number,
): PortraitSplit | null {
  if (width <= 0 || height < 280) return null

  const overview = Math.round(Math.min((width * 555) / 800, height - 140))

  return { overview, detail: height - overview }
}
