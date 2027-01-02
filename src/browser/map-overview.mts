import { minimapPicture } from './engine/engine-pictures.mjs'
import type { MapPainter, MapSurface } from './map-overview.types.mts'

export interface MapRegion {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

export interface MapOverview {
  readonly rect?: MapRegion
  readonly view?: MapRegion
  readonly viewport?: MapRegion
  readonly width: number
  readonly height: number
  readonly level?: number
}

type OptionalMap = MapOverview | null | undefined
type OptionalLayout = MapRegion | null | undefined

const clamp = (value: number, limit: number) =>
  Math.max(0, Math.min(limit, value))

function overlap(first: MapRegion, second: MapRegion) {
  const left = Math.max(first.x, second.x)
  const top = Math.max(first.y, second.y)
  const right = Math.min(first.x + first.w, second.x + second.w)
  const bottom = Math.min(first.y + first.h, second.y + second.h)

  return right <= left || bottom <= top ? null : { left, top, right, bottom }
}

export function mapOverviewGeometry(
  map: OptionalMap,
  width: number,
  height: number,
): MapRegion | null {
  const rect = map?.rect
  if (!rect || !(rect.w > 0) || !(rect.h > 0) || !(width > 0) || !(height > 0))
    return null

  const scale = Math.min(width / rect.w, height / rect.h)

  return {
    x: (width - rect.w * scale) / 2,
    y: (height - rect.h * scale) / 2,
    w: rect.w * scale,
    h: rect.h * scale,
  }
}

export function mapOverviewTarget(
  map: OptionalMap,
  pointX: number,
  pointY: number,
  width: number,
  height: number,
): { x: number; y: number } | null {
  const rect = map?.rect
  const drawn = mapOverviewGeometry(map, width, height)
  if (
    !rect ||
    !drawn ||
    !Number.isFinite(pointX) ||
    !Number.isFinite(pointY) ||
    pointX < drawn.x ||
    pointY < drawn.y ||
    pointX > drawn.x + drawn.w ||
    pointY > drawn.y + drawn.h
  )
    return null

  const column = Math.floor(((pointX - drawn.x) / drawn.w) * rect.w)
  const row = Math.floor(((pointY - drawn.y) / drawn.h) * rect.h)

  return {
    x: rect.x + Math.min(rect.w - 1, column),
    y: rect.y + Math.min(rect.h - 1, row),
  }
}

export function mapOverviewViewport(
  map: OptionalMap,
  layout: OptionalLayout,
  width: number,
  height: number,
): MapRegion | null {
  const drawn = mapOverviewGeometry(map, width, height)
  const view = map?.view
  const area = map?.viewport
  if (!map || !drawn || !view || !area || !layout) return null

  if (!(view.w > 0) || !(view.h > 0) || !(map.width > 0) || !(map.height > 0))
    return null

  const visible = overlap(layout, view)
  if (!visible) return null

  const column = (sceneX: number) =>
    clamp(area.x + ((sceneX - view.x) / view.w) * area.w, map.width)

  const row = (sceneY: number) =>
    clamp(area.y + ((sceneY - view.y) / view.h) * area.h, map.height)

  const [left, right] = [column(visible.left), column(visible.right)]
  const [top, bottom] = [row(visible.top), row(visible.bottom)]
  if (right <= left || bottom <= top) return null

  return {
    x: drawn.x + (left / map.width) * drawn.w,
    y: drawn.y + (top / map.height) * drawn.h,
    w: Math.max(1, ((right - left) / map.width) * drawn.w),
    h: Math.max(1, ((bottom - top) / map.height) * drawn.h),
  }
}

function paintCamera(
  ctx: Pick<MapPainter<MapSurface>, 'strokeStyle' | 'lineWidth' | 'strokeRect'>,
  area: MapRegion,
): void {
  ctx.strokeStyle = '#000'
  ctx.lineWidth = 5
  ctx.strokeRect(area.x, area.y, area.w, area.h)
  ctx.strokeStyle = '#ffe894'
  ctx.lineWidth = 2
  ctx.strokeRect(area.x, area.y, area.w, area.h)
}

export function paintMapOverview<Source extends MapSurface>(
  ctx: MapPainter<Source>,
  source: Source,
  map: OptionalMap,
  layout: OptionalLayout,
): void {
  const { width, height } = ctx.canvas
  const drawn = mapOverviewGeometry(map, width, height)
  const rect = map?.rect
  if (!drawn || !rect) return

  const scaleX = source.width / 800
  const scaleY = source.height / 600
  ctx.save()
  ctx.fillStyle = '#080906'
  ctx.fillRect(0, 0, width, height)
  ctx.imageSmoothingEnabled = false
  const atlas = minimapPicture(map.level)
  const [image, left, top, wide, tall]: [
    Source | HTMLCanvasElement,
    ...number[],
  ] = atlas
    ? [atlas, 0, 0, atlas.width, atlas.height]
    : [
        source,
        rect.x * scaleX,
        rect.y * scaleY,
        rect.w * scaleX,
        rect.h * scaleY,
      ]
  ctx.drawImage(
    image,
    left,
    top,
    wide,
    tall,
    drawn.x,
    drawn.y,
    drawn.w,
    drawn.h,
  )
  const area = mapOverviewViewport(map, layout, width, height)
  if (area) paintCamera(ctx, area)

  ctx.restore()
}
