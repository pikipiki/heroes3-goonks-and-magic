import { renewCreatureIcons } from './engine/engine-pictures.mjs'
import castlePortraits from './castle-hd-portraits-data.mjs'
import factionPortraits from './faction-hd-portraits-data.mjs'
import portraits, { type PortraitCrop } from './goonk-hd-portraits-data.mjs'

interface PortraitUnit {
  readonly key?: string | undefined
}

export interface CreaturePortrait extends PortraitCrop {
  readonly image: HTMLImageElement
}

const images = new Map<string, HTMLImageElement>()

function portraitRect(unit?: PortraitUnit | null): PortraitCrop | undefined {
  const key = String(unit?.key || '').toLowerCase()
  if (key.startsWith('goonk:') || !key.includes(':'))
    return portraits[key.slice(key.lastIndexOf(':') + 1)]

  return castlePortraits[key] || factionPortraits[key]
}

function loadSheet(file: string) {
  const known = images.get(file)
  if (known) return known

  if (typeof Image === 'undefined') return null

  const image = new Image()
  images.set(file, image)
  image.src = new URL('./' + file, import.meta.url).href
  void image
    .decode()
    .then(() => {
      renewCreatureIcons()
      window.dispatchEvent(new Event('goonk-hd-portraits'))
    })
    .catch(() => {})

  return image
}

export const hasHDCreaturePortrait = (unit?: PortraitUnit | null) =>
  !!portraitRect(unit)

export function hdCreaturePortrait(
  unit?: PortraitUnit | null,
): CreaturePortrait | null {
  const rect = portraitRect(unit)
  if (!rect) return null

  const image = loadSheet(rect.file)

  return image?.complete && image.naturalWidth ? { image, ...rect } : null
}

export function paintHDCreature(
  context: Pick<
    CanvasRenderingContext2D,
    'imageSmoothingEnabled' | 'imageSmoothingQuality' | 'drawImage'
  >,
  portrait: CreaturePortrait,
  width: number,
  height: number,
) {
  const zoom = Math.min(
    (width * 0.96) / portrait.w,
    (height * 0.96) / portrait.h,
  )
  const drawnWidth = portrait.w * zoom
  const drawnHeight = portrait.h * zoom
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(
    portrait.image,
    portrait.x,
    portrait.y,
    portrait.w,
    portrait.h,
    (width - drawnWidth) / 2,
    (height - drawnHeight) / 2,
    drawnWidth,
    drawnHeight,
  )
}

for (const { file } of Object.values(portraits)) loadSheet(file)
