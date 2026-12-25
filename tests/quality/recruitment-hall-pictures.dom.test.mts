import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { createHallPictures } from '../../generated/web/recruitment-hall-pictures.mjs'
import { reportScroll, signalWindow } from './browser-signal-fixtures.mjs'
import {
  ARCHER_ID,
  HALBERDIER_ID,
  PIKEMAN_ID,
  hallFrame,
} from './recruitment-fixtures.mts'
import type { HallPictures } from '../../src/browser/recruitment-hall-pictures.types.mjs'

const doubles = vi.hoisted(() => {
  const portraits = new Map<number, { readonly image: string }>()

  function portraitOf(
    unit: { readonly id: number } | undefined,
  ): { readonly image: string } | null {
    return portraits.get(unit?.id ?? 0) ?? null
  }

  return { paintPortrait: vi.fn(), portraits, portraitOf }
})

vi.mock('../../generated/web/goonk-hd-portraits.mjs', () => ({
  hdCreaturePortrait: doubles.portraitOf,
  paintHDCreature: doubles.paintPortrait,
}))

const LIST_BOX = new DOMRect(0, 50, 500, 400)
const PREVIEW = { x: 10, y: 20, w: 30, h: 40 }
const STILL_BOX = new DOMRect(10, 100, 60, 80)
const LIVE_BOX = new DOMRect(10, 300, 60, 80)
const OUTSIDE = [
  new DOMRect(10, -40, 60, 80),
  new DOMRect(10, 460, 60, 80),
  new DOMRect(-70, 100, 60, 80),
  new DOMRect(500, 100, 60, 80),
]
const PICTURE = Object.assign(document.createElement('canvas'), {
  width: 1600,
  height: 1200,
})
const FRAME = {
  ...hallFrame(),
  previewUnits: [{ id: ARCHER_ID, preview: PREVIEW }],
}

const drawImage = vi.fn()
const clearRect = vi.fn()

function icon(
  unitId: number,
  active: boolean,
  place: DOMRect,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')

  canvas.dataset['hallIcon'] = String(unitId)
  canvas.dataset['hallActive'] = String(active)
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(place)

  return canvas
}

function openPictures(reduced = false): {
  readonly panel: HTMLElement
  readonly pictures: HallPictures
} {
  const panel = document.createElement('section')
  const list = document.createElement('div')

  vi.stubGlobal('matchMedia', () => ({ matches: reduced }))
  list.className = 'hall-families'
  vi.spyOn(list, 'getBoundingClientRect').mockReturnValue(LIST_BOX)
  panel.append(list)
  document.body.replaceChildren(panel)

  return { panel, pictures: createHallPictures(panel) }
}

function getContext(): {
  clearRect: typeof clearRect
  drawImage: typeof drawImage
} {
  return { clearRect, drawImage }
}

beforeAll(() => {
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    value: getContext,
  })
})

beforeEach(() => {
  vi.clearAllMocks()
  doubles.portraits.clear()
  vi.stubGlobal('innerHeight', 600)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('paints a still portrait once and the chosen creature on every frame', () => {
  const { panel, pictures } = openPictures()

  doubles.portraits.set(PIKEMAN_ID, { image: 'pikeman' })
  pictures.attach(icon(PIKEMAN_ID, false, STILL_BOX))
  pictures.attach(icon(ARCHER_ID, true, LIVE_BOX))
  OUTSIDE.forEach((place) => pictures.attach(icon(ARCHER_ID, true, place)))
  pictures.receive(FRAME)
  pictures.paint(PICTURE)
  pictures.paint(PICTURE)

  expect(doubles.paintPortrait).toHaveBeenCalledOnce()
  expect(drawImage).toHaveBeenCalledTimes(2)

  reportScroll(panel)
  pictures.paint(PICTURE)
  signalWindow('resize')
  pictures.paint(PICTURE)

  expect(doubles.paintPortrait).toHaveBeenCalledOnce()
})

it('waits for the native portraits and paints them again when they change', () => {
  const { pictures } = openPictures()

  pictures.attach(icon(HALBERDIER_ID, false, STILL_BOX))
  pictures.receive(FRAME)
  pictures.paint(PICTURE)

  expect(drawImage).not.toHaveBeenCalled()

  vi.stubGlobal('goonkPortraitIds', new Map([[HALBERDIER_ID, 0]]))
  vi.stubGlobal('goonkPortraitAtlas', document.createElement('canvas'))
  pictures.paint(PICTURE)
  pictures.paint(PICTURE)

  expect(drawImage).toHaveBeenCalledOnce()

  vi.stubGlobal('goonkPortraitVersion', 7)
  pictures.paint(PICTURE)

  expect(drawImage).toHaveBeenCalledTimes(2)
})

it('keeps the chosen creature still when motion is reduced', () => {
  const { pictures } = openPictures(true)

  pictures.attach(icon(ARCHER_ID, true, LIVE_BOX))
  pictures.receive({ ...FRAME, fortFamilies: [] })
  pictures.paint(PICTURE)

  expect(clearRect).toHaveBeenCalledOnce()
  expect(drawImage).not.toHaveBeenCalled()

  pictures.receive({ mode: 'fort' })
  pictures.paint(PICTURE)

  expect(drawImage).not.toHaveBeenCalled()
})

it('empties and forgets a picture that leaves the screen', () => {
  const { pictures } = openPictures()
  const canvas = icon(ARCHER_ID, true, LIVE_BOX)
  const detach = pictures.attach(canvas)

  pictures.receive(FRAME)
  pictures.paint(PICTURE)

  expect([canvas.width, canvas.height]).toEqual([60, 80])

  detach()
  pictures.paint(PICTURE)

  expect([canvas.width, canvas.height]).toEqual([0, 0])
  expect(drawImage).toHaveBeenCalledOnce()
})
