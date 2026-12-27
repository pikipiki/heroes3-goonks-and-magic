import { screen } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'

vi.hoisted(() => {
  if (
    typeof HTMLImageElement !== 'undefined' &&
    !HTMLImageElement.prototype.decode
  ) {
    HTMLImageElement.prototype.decode = () => Promise.resolve()
  }
})

import {
  createCreaturePortraitArtworkNode,
  creaturePortrait,
  describeCreaturePortrait,
  paintCreaturePortraits,
} from '../../web/creature-portraits.mjs'
import castlePortraits from '../../web/castle-hd-portraits-data.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { announceGameEvent } from './browser-signal-fixtures.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
  delete window.goonkPortraitAtlas
  delete window.goonkPortraitIds
  delete window.goonkPortraitVersion
})

it('renders and paints creature portraits with native atlas, HD portraits and observers', async () => {
  expect(
    creaturePortrait({ id: 7, key: 'core:angel!', name: '<Angel>' }),
  ).toContain('data-creature-key="core:angel"')
  expect(creaturePortrait({ id: 8 })).toContain('aria-label="Creature"')

  let resizeCallback = null
  const observed = new Set()

  class StubResizeObserver {
    constructor(callback) {
      resizeCallback = callback
    }
    observe(target) {
      observed.add(target)
    }
    unobserve(target) {
      observed.delete(target)
    }
  }

  vi.stubGlobal('ResizeObserver', StubResizeObserver)
  vi.stubGlobal('devicePixelRatio', 2)

  const root = document.createElement('div')
  const castleKey = Object.keys(castlePortraits)[0]

  root.innerHTML =
    creaturePortrait({ id: 1, key: 'core:unknown', name: 'A' }) +
    creaturePortrait({ id: 2, key: castleKey, name: 'B' }) +
    creaturePortrait({ id: 3, key: 'core:missing', name: 'C' })
  document.body.append(root)

  const draws = []

  for (const canvas of ['A', 'B', 'C'].map((name) =>
    screen.getByLabelText(name),
  )) {
    Object.defineProperty(canvas, 'getBoundingClientRect', {
      value: () => ({ width: 120, height: 120 }),
    })
    canvas.getContext = () => ({
      clearRect: vi.fn(),
      drawImage: (...args) => draws.push(args),
    })
  }

  window.goonkPortraitAtlas = { width: 768, height: 768 }
  window.goonkPortraitIds = new Map([[1, 3]])
  paintCreaturePortraits(root)
  paintCreaturePortraits(root)

  expect(draws).toHaveLength(1)

  const firstCanvas = screen.getByLabelText('A')

  firstCanvas.remove()
  await Promise.resolve()
  paintCreaturePortraits(root)
  window.goonkPortraitVersion = 0
  announceGameEvent('goonk-portraits')
  announceGameEvent('goonk-portraits')
  announceGameEvent('goonk-hd-portraits')
  resizeCallback?.([{ target: firstCanvas }])

  vi.resetModules()
  vi.stubGlobal('window', undefined)

  const noWinPortraits = await import('../../web/creature-portraits.mjs')

  expect(typeof noWinPortraits.paintCreaturePortraits).toBe('function')
})

it('paints HD creature portraits with and without ResizeObserver', async () => {
  const castleKey = Object.keys(castlePortraits)[0]
  let hdResizeCallback = null

  class StubHdResizeObserver {
    constructor(callback) {
      hdResizeCallback = callback
    }
    observe() {}
    unobserve() {}
  }

  vi.stubGlobal('ResizeObserver', StubHdResizeObserver)
  vi.stubGlobal('devicePixelRatio', 2)
  vi.stubGlobal(
    'Image',
    class {
      constructor() {
        this.complete = true
        this.naturalWidth = 256
      }
      decode() {
        return Promise.resolve()
      }
    },
  )
  vi.resetModules()

  const hdPortraitsMod = await import('../../web/creature-portraits.mjs')
  const hdRoot = document.createElement('div')

  hdRoot.innerHTML = hdPortraitsMod.creaturePortrait({
    id: 2,
    key: castleKey,
    name: 'Pikeman',
  })
  document.body.append(hdRoot)

  const hdCanvas = screen.getByLabelText('Pikeman')

  Object.defineProperty(hdCanvas, 'getBoundingClientRect', {
    value: () => ({ width: 128, height: 128 }),
  })

  const hdDraws = []

  hdCanvas.getContext = () => ({
    clearRect: vi.fn(),
    drawImage: (...args) => hdDraws.push(args),
  })
  hdPortraitsMod.paintCreaturePortraits(hdRoot)
  hdPortraitsMod.paintCreaturePortraits(hdRoot)

  expect(hdDraws).toHaveLength(1)

  hdResizeCallback?.([{ target: hdCanvas }])
  hdPortraitsMod.paintCreaturePortraits(hdRoot)

  vi.stubGlobal('ResizeObserver', undefined)
  vi.stubGlobal('devicePixelRatio', 0)

  const noObserverRoot = document.createElement('div')

  noObserverRoot.innerHTML = hdPortraitsMod.creaturePortrait({
    id: 2,
    key: castleKey,
    name: 'Pikeman',
  })

  const noObsCanvas = noObserverRoot.firstElementChild

  Object.defineProperty(noObsCanvas, 'getBoundingClientRect', {
    value: () => ({ width: 100, height: 100 }),
  })
  noObsCanvas.getContext = () => ({
    clearRect: vi.fn(),
    drawImage: vi.fn(),
  })
  hdPortraitsMod.paintCreaturePortraits(noObserverRoot)
})

it('creates the supplied creature artwork and retains the native canvas fallback', () => {
  const creature = { id: 4, name: 'Archer' }
  const source = './archer.png'
  const native = createCreaturePortraitArtworkNode(creature)
  const artwork = createCreaturePortraitArtworkNode({ id: 4 }, source)
  const picture = describeCreaturePortrait({ id: 4 }, source)

  document.body.append(native, artwork)

  expect(screen.getByRole('img', { name: 'Archer' })).toBe(native)
  expect(screen.getByAltText('')).toBe(artwork)
  expect(artwork.getAttribute('src')).toBe(source)
  expect(picture).toMatchObject({ kind: 'image', source, alt: '' })
})
