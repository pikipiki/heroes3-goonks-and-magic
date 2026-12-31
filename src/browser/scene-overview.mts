import { paintMapOverview } from './map-overview.mjs'
import { mapRelief } from './shown-map-relief.mjs'
import type { FittedLayout } from './mobile-layout.mjs'

type OverviewMap = Parameters<typeof paintMapOverview>[2]

const engineSize = { width: 800, height: 600 }
const town = { width: 800, height: 374 }
const mapPicture = { width: 240, height: 240 }
const townPicture = { width: 240, height: 112 }
const frameColor = '#ffec9e'
const frameWidth = 3

function fitPicture(
  { canvas }: CanvasRenderingContext2D,
  { width, height }: typeof mapPicture,
) {
  if (canvas.width === width && canvas.height === height) return

  canvas.width = width
  canvas.height = height
}

export function paintMapPicture(
  ctx: CanvasRenderingContext2D,
  original: HTMLCanvasElement,
  map: OverviewMap,
  layout: FittedLayout,
): void {
  fitPicture(ctx, mapPicture)
  paintMapOverview(ctx, original, map, layout)
}

export function paintTownPicture(
  ctx: CanvasRenderingContext2D,
  original: HTMLCanvasElement,
  layout: FittedLayout,
): void {
  const { width, height } = townPicture
  fitPicture(ctx, townPicture)
  const sourceWidth = (town.width * original.width) / engineSize.width
  const sourceHeight = (town.height * original.height) / engineSize.height
  ctx.drawImage(original, 0, 0, sourceWidth, sourceHeight, 0, 0, width, height)
  ctx.strokeStyle = frameColor
  ctx.lineWidth = frameWidth
  ctx.strokeRect(
    (layout.x / town.width) * width,
    (layout.y / town.height) * height,
    (layout.w / town.width) * width,
    (layout.h / town.height) * height,
  )
}

export function paintScene(
  ctx: CanvasRenderingContext2D,
  original: HTMLCanvasElement,
  layout: FittedLayout,
): void {
  if (mapRelief.follow(ctx.canvas, layout) === 'relief') {
    return
  }

  const across = original.width / engineSize.width
  const down = original.height / engineSize.height
  ctx.drawImage(
    original,
    layout.x * across,
    layout.y * down,
    layout.w * across,
    layout.h * down,
    layout.dx,
    layout.dy,
    layout.w * layout.scale,
    layout.h * layout.scale,
  )
}
