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
  paintProgressionArtifacts,
  createProgressionChoices,
} from '../../web/progression-choices.mjs'
import {
  creaturePortrait,
  paintCreaturePortraits,
} from '../../web/creature-portraits.mjs'
import castlePortraits from '../../web/castle-hd-portraits-data.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
  delete window.goonkArtifactAtlas
  delete window.goonkArtifactIds
  delete window.goonkPortraitAtlas
  delete window.goonkPortraitIds
  delete window.goonkPortraitVersion
})

const sampleProgressionState = {
  mode: 'dialog',
  windowToken: 5,
  dialogPresentation: {
    progression: 'smith',
    queryId: 9,
    visitedObject: 'Master Smith & <Co>',
    title: 'Fallback',
    lines: ['Rule 1', 'or', 'Rule 2'],
    choices: [
      {
        label: 'Family A\nUpgrade +1',
        familyId: 1,
        familyName: 'Alpha',
        icon: 4,
        selectable: true,
        selected: true,
      },
      {
        label: 'Family B\nUpgrade +2',
        familyId: 2,
        familyName: undefined,
        icon: 5,
        selectable: true,
        selected: false,
      },
      {
        label: 'Family B\nLocked',
        familyId: 2,
        familyName: undefined,
        selectable: false,
        selected: false,
      },
    ],
  },
}

it('renders progression choices, handles families, selection, confirm, cancel and artifact icons', async () => {
  const root = document.createElement('div')
  document.body.append(root)
  const commands = []
  const progression = createProgressionChoices({
    root,
    command: (...args) => commands.push(args),
  })

  expect(progression.update({ mode: 'map' })).toBe(false)
  expect(progression.paint()).toBe(false)

  const state = sampleProgressionState
  localeSession.language = 'fr'
  expect(progression.update(state)).toBe(true)
  expect(progression.paint()).toBe(true)

  const panel = root.querySelector('.progression-choices')
  const iconDraws = []
  for (const canvas of panel.querySelectorAll('[data-progression-icon]')) {
    canvas.getContext = () => ({ drawImage: (...args) => iconDraws.push(args) })
  }
  window.goonkArtifactAtlas = { width: 768, height: 768 }
  window.goonkArtifactIds = new Map([[4, 10]])
  paintProgressionArtifacts(panel)
  paintProgressionArtifacts(panel)
  expect(iconDraws).toHaveLength(1)

  const familySelect = panel.querySelector('[data-progression-family]')
  familySelect.value = '2'
  familySelect.dispatchEvent(new Event('change', { bubbles: true }))
  expect(commands.at(-1)).toEqual([98, 1, 9])

  const selectedState = {
    ...state,
    dialogPresentation: {
      ...state.dialogPresentation,
      choices: state.dialogPresentation.choices.map((entry, idx) => ({
        ...entry,
        selected: idx === 1,
      })),
    },
  }
  progression.update(selectedState)
  panel.querySelector('[data-progression-choice="1"]').click()
  expect(commands.at(-1)).toEqual([98, 1, 9])

  progression.update(selectedState)
  panel.querySelector('[data-progression-confirm]').click()
  expect(commands.at(-1)).toEqual([99, 1, 9])
  panel.querySelector('[data-progression-cancel]').click()
  expect(commands.at(-1)).toEqual([100, 0, 9])

  localeSession.language = 'en'
  progression.update({
    mode: 'dialog',
    windowToken: 6,
    dialogPresentation: {
      progression: 'plain',
      queryId: 10,
      title: 'Plain Choice',
      choices: [
        {
          label: 'Option & <1>',
          selectable: true,
          selected: false,
        },
        {
          label: 'Locked',
          selectable: false,
          selected: false,
        },
      ],
    },
  })
  panel.querySelector('h2').click()
  const lockedBtn = panel.querySelector('[data-progression-choice="1"]')
  lockedBtn.disabled = false
  lockedBtn.click()
  expect(panel.textContent).toContain('Choose an improvement.')

  progression.update({ mode: 'map' })
  const confirmBtn = panel.querySelector('[data-progression-confirm]')
  confirmBtn.disabled = false
  confirmBtn.click()
})

it('handles invalid family selection and focused select in progression choices', () => {
  const root = document.createElement('div')
  document.body.append(root)
  const commands = []
  const progression = createProgressionChoices({
    root,
    command: (...args) => commands.push(args),
  })
  progression.update(sampleProgressionState)
  const panel = root.querySelector('.progression-choices')
  const famSel = panel.querySelector('[data-progression-family]')
  famSel.focus()
  progression.update(sampleProgressionState)
  famSel.value = ''
  famSel.dispatchEvent(new Event('change', { bubbles: true }))
  panel.dispatchEvent(new Event('change', { bubbles: true }))
  expect(commands).toEqual([])
})

it('imports progression-choices safely when document is unavailable', async () => {
  installScreenComponents().dispose()
  await Promise.resolve()
  vi.resetModules()
  vi.doMock('../../web/ui/material-components.mjs', () => ({
    useScreenComponents: vi.fn(),
    screenHeaderMarkup: () => '',
    renderMarkup: vi.fn(),
  }))
  vi.stubGlobal('document', undefined)
  const noDocMod = await import('../../web/progression-choices.mjs')
  expect(typeof noDocMod.createProgressionChoices).toBe('function')
  vi.doUnmock('../../web/ui/material-components.mjs')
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
  for (const canvas of root.querySelectorAll('canvas')) {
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

  const firstCanvas = root.querySelector('[data-creature-portrait="1"]')
  firstCanvas.remove()
  await Promise.resolve()
  paintCreaturePortraits(root)
  window.goonkPortraitVersion = 0
  window.dispatchEvent(new Event('goonk-portraits'))
  window.dispatchEvent(new Event('goonk-portraits'))
  window.dispatchEvent(new Event('goonk-hd-portraits'))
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
  const hdCanvas = hdRoot.querySelector('canvas')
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
  const noObsCanvas = noObserverRoot.querySelector('canvas')
  Object.defineProperty(noObsCanvas, 'getBoundingClientRect', {
    value: () => ({ width: 100, height: 100 }),
  })
  noObsCanvas.getContext = () => ({
    clearRect: vi.fn(),
    drawImage: vi.fn(),
  })
  hdPortraitsMod.paintCreaturePortraits(noObserverRoot)
})
