import { userEvent, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { reportScroll, signalWindow } from './browser-signal-fixtures.mjs'
import {
  canvasContext,
  hallDouble,
  mountPresentation,
  pikeman,
  useStyleIterator,
} from './creature-presentation-fixtures.mjs'

const doubles = vi.hoisted(() => {
  globalThis.Image = class QuietImage {
    decode() {
      return Promise.resolve()
    }
  }

  return { hall: null, portraits: new Map(), paintHD: null }
})

vi.mock('../../web/recruitment-families.mjs', () => ({
  createRecruitmentHall: () => doubles.hall,
}))
vi.mock('../../web/creature-portraits.mjs', () => ({
  creaturePortrait: () => '<i></i>',
}))
vi.mock('../../web/goonk-hd-portraits.mjs', () => ({
  hasHDCreaturePortrait: (unit) => doubles.portraits.has(unit?.id),
  hdCreaturePortrait: (unit) => doubles.portraits.get(unit?.id) ?? null,
  paintHDCreature: (...args) => doubles.paintHD(...args),
}))

const { createCreaturePresentation } =
  await import('../../web/creature-presentation.mjs')

const globals = [
  'goonkPortraitIds',
  'goonkPortraitAtlas',
  'goonkPortraitVersion',
  'goonkCreaturePreviewRects',
  'goonkCreaturePreviewAtlas',
  'goonkCreaturePreviewVersion',
]
const source = { width: 1600, height: 1200 }
let context

useStyleIterator()
beforeEach(() => {
  context = canvasContext()
  doubles.paintHD = vi.fn()
  doubles.portraits.clear()
  vi.stubGlobal('innerHeight', 600)
})
afterEach(() => {
  for (const name of globals) delete window[name]

  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const rect = (top, height = 80, left = 10, width = 60) => ({
  top,
  bottom: top + height,
  left,
  right: left + width,
  width,
  height,
})

const placed = (element, box) => {
  element.getBoundingClientRect = () => box

  return element
}

const iconCanvas = (dataset, box = rect(100)) => {
  const canvas = document.createElement('canvas')

  Object.assign(canvas.dataset, dataset)

  return placed(canvas, box)
}

const mount = (reduced = false) => {
  doubles.hall = hallDouble()

  return mountPresentation(createCreaturePresentation, reduced)
}

const creaturePicture = (view) =>
  within(view.panel).getByLabelText(/^Animated Pikeman/u, {
    selector: 'canvas',
  })

const preview = { x: 10, y: 20, w: 30, h: 40 }

it('skips hidden panels and documents, and crops the live preview', () => {
  const view = mount()

  view.presentation.update({ mode: 'map' })

  expect(view.presentation.paint(source)).toBe(false)

  view.presentation.update({
    mode: 'creature',
    creatureUnit: pikeman,
    previewUnits: [{ ...pikeman, preview }],
  })

  const canvas = placed(creaturePicture(view), rect(0, 80, 0, 60))
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)

  expect(view.presentation.paint(source)).toBe(true)
  expect(context.drawImage).not.toHaveBeenCalled()

  hidden.mockRestore()

  expect(view.presentation.paint(source)).toBe(true)
  expect([canvas.width, canvas.height]).toEqual([60, 80])
  expect(context.fillRect).toHaveBeenCalledWith(0, 0, 60, 80)
  expect(context.drawImage).toHaveBeenLastCalledWith(
    source,
    20,
    40,
    60,
    80,
    0,
    0,
    60,
    80,
  )

  view.presentation.paint(source)

  expect(context.drawImage).toHaveBeenCalledTimes(2)

  for (const box of [rect(-90), rect(700), rect(0, 0, 0, 0)]) {
    placed(canvas, box)
    view.presentation.paint(source)
  }

  expect(context.drawImage).toHaveBeenCalledTimes(2)
})

it('paints atlas previews once per version', () => {
  const view = mount()
  const atlasUnit = {
    ...pikeman,
    preview,
    previewAtlas: true,
    previewKey: 'pike',
  }

  view.presentation.update({
    mode: 'creature',
    creatureUnit: pikeman,
    previewUnits: [atlasUnit],
  })
  placed(creaturePicture(view), rect(0, 80, 0, 60))
  view.presentation.paint(source)

  expect(context.drawImage).not.toHaveBeenCalled()

  window.goonkCreaturePreviewRects = new Map([
    ['pike', { x: 1, y: 2, w: 3, h: 4 }],
    [1, { x: 5, y: 6, w: 7, h: 8 }],
  ])
  window.goonkCreaturePreviewAtlas = { atlas: true }
  window.goonkCreaturePreviewVersion = 1
  view.presentation.paint(source)

  expect(context.drawImage).toHaveBeenLastCalledWith(
    window.goonkCreaturePreviewAtlas,
    1,
    2,
    3,
    4,
    0,
    0,
    60,
    80,
  )

  view.presentation.paint(source)

  expect(context.drawImage).toHaveBeenCalledOnce()

  window.goonkCreaturePreviewVersion = 2
  view.presentation.update({
    mode: 'creature',
    creatureUnit: pikeman,
    previewUnits: [{ ...atlasUnit, previewKey: undefined }],
  })
  placed(creaturePicture(view), rect(0, 80, 0, 60))
  view.presentation.paint(source)

  expect(context.drawImage).toHaveBeenLastCalledWith(
    window.goonkCreaturePreviewAtlas,
    5,
    6,
    7,
    8,
    0,
    0,
    60,
    80,
  )
})

it('falls back to HD portraits and the portrait atlas', () => {
  const view = mount()
  const portrait = { image: 'hd', w: 10, h: 10 }

  doubles.portraits.set(1, portrait)
  vi.stubGlobal('devicePixelRatio', 4)
  view.presentation.update({
    mode: 'creature',
    creatureUnit: pikeman,
    previewUnits: [pikeman],
  })

  const canvas = placed(creaturePicture(view), rect(0, 20, 0, 10))

  view.presentation.paint(source)

  expect(doubles.paintHD).toHaveBeenCalledWith(context, portrait, 30, 60)

  doubles.portraits.clear()
  vi.stubGlobal('devicePixelRatio', 0)
  view.presentation.paint(source)

  expect([canvas.width, canvas.height]).toEqual([10, 20])
  expect(context.drawImage).not.toHaveBeenCalled()

  window.goonkPortraitIds = new Map([[1, 9]])
  view.presentation.paint(source)

  expect(context.drawImage).not.toHaveBeenCalled()

  window.goonkPortraitAtlas = { portraits: true }
  view.presentation.paint(source)

  expect(context.drawImage).toHaveBeenLastCalledWith(
    window.goonkPortraitAtlas,
    96,
    96,
    96,
    96,
    0,
    5,
    10,
    10,
  )
})

function fortIcons() {
  const still = iconCanvas({ hallIcon: '1' }, rect(100))
  const pending = iconCanvas({ hallIcon: '2' }, rect(200))
  const live = iconCanvas({ hallIcon: '4', hallActive: 'true' }, rect(300))
  const stage = iconCanvas({ hallPreview: '3' }, rect(300, 80, 100))
  const outside = [
    rect(-40),
    rect(460),
    rect(100, 80, -70),
    rect(100, 80, 450),
  ].map((box) => iconCanvas({ hallIcon: '4', hallActive: 'true' }, box))

  return {
    still,
    pending,
    live,
    stage,
    all: [still, pending, live, stage, ...outside],
  }
}

const fortState = {
  mode: 'fort',
  turn: true,
  fortFamilies: [{ variants: [{ id: 1 }] }, {}],
  previewUnits: [
    { id: 4, preview },
    { id: 3, preview },
  ],
}

it('paints only the fort icons inside the gallery until every portrait is ready', async () => {
  const view = mount()
  const icons = fortIcons()

  doubles.hall.canvases = icons.all
  doubles.portraits.set(1, { image: 'one' })
  view.presentation.update(fortState)

  const families = placed(document.createElement('div'), rect(50, 400, 0, 500))

  families.className = 'hall-families'
  view.panel.append(families)
  view.presentation.paint(source)

  expect(doubles.paintHD).toHaveBeenCalledOnce()
  expect(context.drawImage).toHaveBeenCalledTimes(2)

  window.goonkPortraitIds = new Map([[2, 0]])
  window.goonkPortraitAtlas = { version: 1 }
  view.presentation.paint(source)

  expect(doubles.paintHD).toHaveBeenCalledTimes(2)
  expect(context.drawImage).toHaveBeenCalledWith(
    window.goonkPortraitAtlas,
    0,
    0,
    96,
    96,
    0,
    10,
    60,
    60,
  )

  view.presentation.paint(source)

  expect(doubles.paintHD).toHaveBeenCalledTimes(2)

  window.goonkPortraitAtlas = { version: 2 }
  view.presentation.paint(source)
  window.goonkPortraitVersion = 7
  view.presentation.paint(source)

  expect(doubles.paintHD).toHaveBeenCalledTimes(4)

  reportScroll(view.panel)
  view.presentation.paint(source)
  signalWindow('resize')
  await userEvent.click(view.panel)
  view.presentation.paint(source)

  expect(doubles.paintHD).toHaveBeenCalledTimes(4)
  expect(icons.stage.width).toBe(60)
})

it('keeps active fort icons still when motion is reduced', () => {
  const view = mount(true)
  const icons = fortIcons()

  doubles.hall.canvases = [icons.live, icons.pending]
  view.presentation.update({
    mode: 'fort',
    turn: true,
    previewUnits: [{ id: 4, preview }],
  })
  view.presentation.paint(source)

  expect(context.drawImage).not.toHaveBeenCalled()
  expect(icons.live.width).toBe(60)

  view.presentation.paint(source)

  expect(context.clearRect).toHaveBeenCalledTimes(4)
})
