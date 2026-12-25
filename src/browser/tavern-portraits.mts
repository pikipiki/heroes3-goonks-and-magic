import { plainGameText } from './game-text.mjs'
import { hdCreaturePortrait, paintHDCreature } from './goonk-hd-portraits.mjs'
import heroPortraits from './goonk-hero-portraits-data.mjs'
import { required } from './required-value.mjs'
import type { TavernHero } from './tavern-markup.mjs'

export interface TavernPortrait {
  readonly canvas: HTMLCanvasElement
  readonly context: CanvasRenderingContext2D | null
  readonly hero: TavernHero
}

const nativeWidth = 800
const nativeHeight = 600

export function findPortraits(
  panel: Element,
  heroes: readonly TavernHero[],
): TavernPortrait[] {
  const canvases = panel.querySelectorAll<HTMLCanvasElement>(
    '[data-tavern-portrait]',
  )

  return [...canvases].map((canvas, index) => ({
    canvas,
    context: canvas.getContext('2d'),
    hero: required(heroes[index], 'tavern hero'),
  }))
}

function matchDisplayDensity(canvas: HTMLCanvasElement) {
  const bounds = canvas.getBoundingClientRect()
  const ratio = window.devicePixelRatio || 1
  const width = Math.max(1, Math.ceil(canvas.clientWidth * ratio))
  const height = Math.max(1, Math.ceil(canvas.clientHeight * ratio))
  if (!bounds.width || !bounds.height) return

  if (canvas.width === width && canvas.height === height) return

  canvas.width = width
  canvas.height = height
}

export function paintPortrait(
  { canvas, context, hero }: TavernPortrait,
  source: HTMLCanvasElement,
): void {
  const { rect } = hero
  const key = heroPortraits[plainGameText(hero.name)]
  const portrait = key ? hdCreaturePortrait({ key }) : null
  matchDisplayDensity(canvas)
  canvas.classList.toggle('tavern-identity__portrait--hd', !!portrait)
  const { width, height } = canvas
  if (portrait) {
    const pencil = required(context, 'portrait context')
    pencil.clearRect(0, 0, width, height)
    paintHDCreature(pencil, portrait, width, height)
  } else if (rect && rect.w > 0 && rect.h > 0) {
    const scaleX = source.width / nativeWidth
    const scaleY = source.height / nativeHeight
    required(context, 'portrait context').drawImage(
      source,
      rect.x * scaleX,
      rect.y * scaleY,
      rect.w * scaleX,
      rect.h * scaleY,
      0,
      0,
      width,
      height,
    )
  }
}
