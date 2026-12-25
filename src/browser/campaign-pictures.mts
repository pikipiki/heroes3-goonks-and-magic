import { required } from './required-value.mjs'
import type {
  CampaignScreenData,
  PictureArea,
} from './engine/campaign-setup-schema.mjs'

export type CampaignSource = CanvasImageSource & {
  readonly width: number
  readonly height: number
}

interface PictureSize {
  readonly width: number
  readonly height: number
}

const NATIVE_WIDTH = 800
const NATIVE_HEIGHT = 600
const HIGHEST_PIXEL_RATIO = 2
const EMPTY_COLOUR = '#19130c'

const WHOLE_SCENE: PictureArea = {
  x: 0,
  y: 0,
  w: NATIVE_WIDTH,
  h: NATIVE_HEIGHT,
}

function pixelSizeOf(canvas: HTMLCanvasElement): PictureSize {
  const bounds = canvas.getBoundingClientRect()
  const ratio = Math.min(devicePixelRatio || 1, HIGHEST_PIXEL_RATIO)

  return {
    width: Math.max(1, Math.round(bounds.width * ratio)),
    height: Math.max(1, Math.round(bounds.height * ratio)),
  }
}

function resize(canvas: HTMLCanvasElement, size: PictureSize): void {
  if (canvas.width !== size.width || canvas.height !== size.height) {
    canvas.width = size.width
    canvas.height = size.height
  }
}

function paintArea(
  canvas: HTMLCanvasElement | null,
  area: PictureArea | undefined,
  source: CampaignSource,
): void {
  if (!canvas || !area?.w) {
    return
  }

  const across = source.width / NATIVE_WIDTH
  const down = source.height / NATIVE_HEIGHT
  const { width, height } = pixelSizeOf(canvas)

  resize(canvas, { width, height })

  const context = required(canvas.getContext('2d'), 'campaign canvas context')
  const scale = Math.min(width / area.w, height / area.h)
  const drawnWidth = area.w * scale
  const drawnHeight = area.h * scale

  context.fillStyle = EMPTY_COLOUR
  context.fillRect(0, 0, width, height)
  context.drawImage(
    source,
    area.x * across,
    area.y * down,
    area.w * across,
    area.h * down,
    (width - drawnWidth) / 2,
    (height - drawnHeight) / 2,
    drawnWidth,
    drawnHeight,
  )
}

export function paintCampaign(
  panel: Element,
  { campaignScenario, rect = WHOLE_SCENE }: CampaignScreenData,
  source: CampaignSource,
): void {
  function paint(selector: string, area: PictureArea | undefined): void {
    paintArea(panel.querySelector<HTMLCanvasElement>(selector), area, source)
  }

  paint('.campaign-map', campaignScenario?.mapRect)
  paint('.campaign-video', rect)

  for (const bonus of campaignScenario?.bonuses ?? []) {
    paint(`[data-campaign-bonus-preview="${bonus.id}"]`, bonus.rect)
  }
}
