import { creatureIcons, renewCreatureIcons } from './engine/engine-pictures.mjs'
import { hdCreaturePortrait, paintHDCreature } from './goonk-hd-portraits.mjs'
import { getLanguage } from './locale-state.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import type {
  CreaturePortraitArtwork,
  CreaturePortraitCanvas,
} from '../components/creature/CreaturePortrait/CreaturePortrait.types'

interface PortraitUnit {
  readonly id?: number | undefined
  readonly key?: string | undefined
  readonly name?: string | null | undefined
}

interface PortraitCanvas extends HTMLCanvasElement {
  _portraitSource?: CanvasImageSource
  _portraitIndex?: number
  _portraitVersion?: number | undefined
}

interface Artwork {
  readonly source: CanvasImageSource
  readonly size: number
  readonly draw: (context: CanvasRenderingContext2D) => void
}

interface WatchedRoot {
  observer?: MutationObserver
  dirty: boolean
  nodes: PortraitCanvas[]
}

export const CREATURE_PORTRAIT_EDGE = 96
const atlasColumns = 8
const largestPortrait = 768
const portraitSelector = '[data-creature-portrait]'
const watchedRoots = new WeakMap<ParentNode, WatchedRoot>()
const portraitSizes = new WeakMap<Element, number>()
let resizeObserver: ResizeObserver | undefined

export function creaturePortraitKey(unit: PortraitUnit): string {
  return String(unit.key || '').replace(/[^a-z0-9:_.-]/gi, '')
}

export function creaturePortraitLabel(unit: PortraitUnit): string {
  const name =
    unit.name || readMessage('creaturePortrait.fallback', getLanguage())

  return String(name).replace(/[&<>"']/g, '')
}

export function describeCreaturePortrait(
  unit: PortraitUnit,
  source: string | undefined,
): CreaturePortraitArtwork {
  const creatureId = String(Number(unit.id))
  const creatureKey = creaturePortraitKey(unit)
  const label = creaturePortraitLabel(unit)
  const canvas: CreaturePortraitCanvas = {
    kind: 'canvas',
    creatureId,
    creatureKey,
    label,
  }
  if (!source) {
    return canvas
  }

  const fallback: CreaturePortraitCanvas = { ...canvas, creatureKey: '' }
  const altText = unit.name ?? ''

  return { kind: 'image', source, alt: altText, fallback }
}

export function creaturePortrait(unit: PortraitUnit): string {
  const creatureId = Number(unit.id)
  const portraitName = creaturePortraitLabel(unit)
  const assetKey = creaturePortraitKey(unit)

  return `<canvas class="unit-portrait" width="96" height="96" data-creature-portrait="${creatureId}" data-creature-key="${assetKey}" role="img" aria-label="${portraitName}"></canvas>`
}

export function createCreaturePortraitArtworkNode(
  unit: PortraitUnit,
  source: string | undefined,
): HTMLImageElement | HTMLCanvasElement {
  if (!source) {
    return createCreaturePortraitNode(unit)
  }

  const portraitImage = document.createElement('img')
  portraitImage.dataset['nativePortrait'] = String(Number(unit.id))
  portraitImage.src = source
  portraitImage.alt = unit.name ?? ''

  return portraitImage
}

export function createCreaturePortraitNode(
  unit: PortraitUnit,
): HTMLCanvasElement {
  const creatureId = String(Number(unit.id))
  const canvas = document.createElement('canvas')
  canvas.className = 'unit-portrait'
  canvas.width = CREATURE_PORTRAIT_EDGE
  canvas.height = CREATURE_PORTRAIT_EDGE
  canvas.dataset['creaturePortrait'] = creatureId
  canvas.dataset['creatureKey'] = creaturePortraitKey(unit)
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', creaturePortraitLabel(unit))

  return canvas
}

function watchRoot(root: ParentNode) {
  const known = watchedRoots.get(root)
  if (known) return known

  const record: WatchedRoot = { dirty: true, nodes: [] }
  record.observer = new MutationObserver(() => {
    record.dirty = true
  })
  record.observer.observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['data-creature-portrait', 'data-creature-key'],
  })
  watchedRoots.set(root, record)

  return record
}

function portraitCanvases(root: ParentNode) {
  if (
    typeof MutationObserver === 'undefined' ||
    typeof ResizeObserver === 'undefined'
  )
    return root.querySelectorAll<PortraitCanvas>(portraitSelector)

  const record = watchRoot(root)
  if (record.dirty) {
    const nodes = [...root.querySelectorAll<PortraitCanvas>(portraitSelector)]
    const present = new Set(nodes)
    for (const old of record.nodes)
      if (!present.has(old)) {
        resizeObserver?.unobserve(old)
        portraitSizes.delete(old)
      }

    record.nodes = nodes
    record.dirty = false
  }

  return record.nodes
}

function measure(canvas: HTMLCanvasElement) {
  const { width, height } = canvas.getBoundingClientRect()

  return Math.max(width, height)
}

function portraitSize(canvas: HTMLCanvasElement) {
  if (typeof ResizeObserver === 'undefined') return measure(canvas)

  resizeObserver ??= new ResizeObserver((entries) => {
    for (const { target } of entries) portraitSizes.delete(target)
  })
  const known = portraitSizes.get(canvas)
  if (known !== undefined) return known

  const size = measure(canvas)
  portraitSizes.set(canvas, size)
  resizeObserver.observe(canvas)

  return size
}

function detailedArtwork(canvas: PortraitCanvas): Artwork | null {
  const portrait = hdCreaturePortrait({ key: canvas.dataset['creatureKey'] })
  if (!portrait) return null

  const pixels = Math.ceil(portraitSize(canvas) * (devicePixelRatio || 1))
  const size = Math.min(
    largestPortrait,
    Math.max(CREATURE_PORTRAIT_EDGE, pixels),
  )

  return {
    source: portrait.image,
    size,
    draw: (context) => paintHDCreature(context, portrait, size, size),
  }
}

function atlasArtwork(creatureId: number): Artwork | null {
  const { atlas: source, cells } = creatureIcons()
  const index = cells?.get(creatureId)
  if (!source || index === undefined) return null

  const left = (index % atlasColumns) * CREATURE_PORTRAIT_EDGE
  const top = Math.floor(index / atlasColumns) * CREATURE_PORTRAIT_EDGE
  const cell = [CREATURE_PORTRAIT_EDGE, CREATURE_PORTRAIT_EDGE] satisfies [
    number,
    number,
  ]

  return {
    source,
    size: CREATURE_PORTRAIT_EDGE,
    draw: (context) =>
      context.drawImage(source, left, top, ...cell, 0, 0, ...cell),
  }
}

export function paintCreaturePortrait(canvas: PortraitCanvas): void {
  const creatureId = Number(canvas.dataset['creaturePortrait'])
  const artwork = detailedArtwork(canvas) ?? atlasArtwork(creatureId)
  if (!artwork) return

  const { source, size, draw } = artwork
  const { version } = creatureIcons()
  if (
    canvas._portraitSource === source &&
    canvas._portraitIndex === creatureId &&
    canvas._portraitVersion === version &&
    canvas.width === size
  )
    return

  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = size
    canvas.height = size
  }

  const context = canvas.getContext('2d')
  if (!context) throw new TypeError('Canvas drawing is unavailable')

  context.clearRect(0, 0, size, size)
  draw(context)
  canvas._portraitSource = source
  canvas._portraitIndex = creatureId
  canvas._portraitVersion = version
}

export function paintCreaturePortraits(root: ParentNode) {
  for (const canvas of portraitCanvases(root)) paintCreaturePortrait(canvas)
}

if (typeof window !== 'undefined') {
  window.addEventListener('goonk-portraits', () => {
    renewCreatureIcons()
    paintCreaturePortraits(document)
  })
  window.addEventListener('goonk-hd-portraits', () =>
    paintCreaturePortraits(document),
  )
}
