import { plainGameText } from './game-text.mjs'
import { hdCreaturePortrait, paintHDCreature } from './goonk-hd-portraits.mjs'
import heroPortraits from './goonk-hero-portraits-data.mjs'
import { drawNativeArea } from './native-area.mjs'
import { required } from './required-value.mjs'
import type { TavernHero } from './engine/tavern-schema.mjs'

const HD_CLASS = 'tavern-identity__portrait--hd'

function matchDisplayDensity(canvas: HTMLCanvasElement): void {
  const bounds = canvas.getBoundingClientRect()
  const ratio = window.devicePixelRatio || 1
  const width = Math.max(1, Math.ceil(canvas.clientWidth * ratio))
  const height = Math.max(1, Math.ceil(canvas.clientHeight * ratio))

  if (!bounds.width || !bounds.height) {
    return
  }

  if (canvas.width === width && canvas.height === height) {
    return
  }

  canvas.width = width
  canvas.height = height
}

export function paintPortrait(
  canvas: HTMLCanvasElement,
  { name, rect }: TavernHero,
  source: HTMLCanvasElement,
): void {
  const portraitKey = heroPortraits[plainGameText(name)]
  const portrait = portraitKey ? hdCreaturePortrait({ key: portraitKey }) : null

  matchDisplayDensity(canvas)
  canvas.classList.toggle(HD_CLASS, !!portrait)

  if (portrait) {
    const { width, height } = canvas
    const pencil = required(canvas.getContext('2d'), 'portrait context')

    pencil.clearRect(0, 0, width, height)
    paintHDCreature(pencil, portrait, width, height)
  } else if (rect) {
    drawNativeArea(canvas, source, rect)
  }
}
