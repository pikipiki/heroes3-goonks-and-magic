import { wideFieldPoint } from './battle-wide-shown.mjs'
export interface LayoutPoint {
  readonly x: number
  readonly y: number
}

export interface LayoutRegion extends LayoutPoint {
  readonly w: number
  readonly h: number
}

export interface FittedLayout extends LayoutRegion {
  readonly scale: number
  readonly dx: number
  readonly dy: number
}

export interface LayoutFocus {
  readonly x?: number | null
  readonly y?: number | null
}

export interface PricedUnit {
  readonly count: number
  readonly cost?: readonly number[] | null
}

const buildReasons: Readonly<Record<number, string>> = {
  0: 'Un capitole existe déjà',
  1: 'Un accès à l’eau est nécessaire',
  2: 'Construction interdite dans cette ville',
  4: 'Déjà construit',
  5: 'Une construction par jour',
  6: 'Ressources insuffisantes',
  8: 'Prérequis manquants',
  9: 'Construire le logement de base',
}

export function fitRegion(
  viewWidth: number,
  viewHeight: number,
  region: LayoutRegion,
  zoom = 1,
  focus?: LayoutFocus | null,
): FittedLayout {
  const base = Math.min(viewWidth / region.w, viewHeight / region.h)
  const scale = base * zoom
  const width = Math.min(region.w, viewWidth / scale)
  const height = Math.min(region.h, viewHeight / scale)
  const centerX = focus?.x ?? region.x + region.w / 2
  const centerY = focus?.y ?? region.y + region.h / 2

  return {
    x: Math.max(
      region.x,
      Math.min(region.x + region.w - width, centerX - width / 2),
    ),
    y: Math.max(
      region.y,
      Math.min(region.y + region.h - height, centerY - height / 2),
    ),
    w: width,
    h: height,
    scale,
    dx: (viewWidth - width * scale) / 2,
    dy: (viewHeight - height * scale) / 2,
  }
}

export function scenePoint(
  viewX: number,
  viewY: number,
  layout: FittedLayout,
): LayoutPoint | null {
  const wanted = wideFieldPoint({ x: viewX, y: viewY })

  if (wanted) {
    const across = Math.round(wanted.x)
    const down = Math.round(wanted.y)

    return { x: across, y: down }
  }

  if (
    viewX < layout.dx ||
    viewY < layout.dy ||
    viewX > layout.dx + layout.w * layout.scale ||
    viewY > layout.dy + layout.h * layout.scale
  )
    return null

  return {
    x: Math.round(layout.x + (viewX - layout.dx) / layout.scale),
    y: Math.round(layout.y + (viewY - layout.dy) / layout.scale),
  }
}

export const buildReason = (state: number): string =>
  buildReasons[state] || 'Prérequis non remplis'

export function affordable(
  unit: PricedUnit,
  resources: readonly number[] = [],
): number {
  let max = unit.count
  unit.cost?.forEach((cost, index) => {
    if (cost > 0)
      max = Math.min(max, Math.floor((resources[index] || 0) / cost))
  })

  return Math.max(0, max)
}

export const BATTLE_REGION: LayoutRegion = { x: 0, y: 0, w: 800, h: 600 }

export const mapDrag = (
  deltaX: number,
  deltaY: number,
  scale: number,
): LayoutPoint => ({ x: -deltaX / scale, y: -deltaY / scale })

export function battleHex(point: LayoutPoint): LayoutPoint | undefined {
  let best: LayoutPoint | undefined
  let distance = Infinity
  for (let row = 0; row < 11; row++)
    for (let col = 1; col < 16; col++) {
      const center = {
        x: 36 + (row % 2 === 0 ? 22 : 0) + 44 * col,
        y: 112 + 42 * row,
      }
      const delta = (center.x - point.x) ** 2 + (center.y - point.y) ** 2
      if (delta < distance) {
        best = center
        distance = delta
      }
    }

  return best
}

export const TOWN_REGION: LayoutRegion = { x: 0, y: 0, w: 800, h: 374 }

export function fitTown(
  width: number,
  height: number,
  focus?: LayoutFocus | null,
  whole = false,
): FittedLayout {
  const region = TOWN_REGION
  const base = Math.min(width / region.w, height / region.h)
  const cover = Math.max(width / region.w, height / region.h)

  return fitRegion(width, height, region, whole ? 1 : cover / base, focus)
}
