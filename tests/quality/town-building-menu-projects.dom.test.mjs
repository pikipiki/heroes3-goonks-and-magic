import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  ControllableImage,
  MockResizeObserver,
  mountTownMenu,
  restoreImageDecode,
  sampleTownState,
} from './town-building-menu-fixtures.mjs'

beforeEach(() => {
  vi.useFakeTimers()
  ControllableImage.mode = 'complete'
  ControllableImage.instances = []
  MockResizeObserver.callbacks = []
  vi.stubGlobal('Image', ControllableImage)
  vi.stubGlobal('ResizeObserver', MockResizeObserver)
})

afterEach(() => {
  installScreenComponents().dispose()
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

afterAll(restoreImageDecode)

it('selects project steps directly, sorts tied prerequisites and clears project on goal completion', async () => {
  const state = sampleTownState({
    armyTownId: 4,
    buildings: [
      {
        id: 10,
        key: 'core:fort',
        name: 'Fort',
        description: '',
        built: false,
        allowed: true,
        state: 0,
        cost: [0, 0, 0, 0, 0, 0, 5000],
      },
      {
        id: 11,
        key: 'core:blacksmith',
        name: 'Forge',
        description: 'Char',
        built: false,
        allowed: true,
        state: 0,
        missingPrerequisites: [],
        cost: [0, 0, 0, 0, 0, 0, 1000],
      },
      {
        id: 3,
        key: 'core:castle',
        name: 'Château',
        description: 'Fortifications',
        built: false,
        allowed: false,
        state: 8,
        missingPrerequisites: [10, 11],
        cost: [0, 0, 0, 0, 0, 0, 5000],
      },
    ],
  })
  const view = await mountTownMenu({ initialState: state })
  await view.menu.open()

  view.body.querySelector('[data-building-id="3"]').click()
  const stepBtn = view.body.querySelector('[data-building-project-step="10"]')
  stepBtn.focus()
  stepBtn.click()
  expect(view.body.querySelector('.building-detail h3').textContent).toBe(
    'Fort',
  )

  view.body.querySelector('[data-building-project-step="3"]').click()
  view.sheet.querySelector('[data-building-prerequisite="10"]').click()
  expect(view.body.querySelector('.building-detail h3').textContent).toBe(
    'Fort',
  )

  view.body.querySelector('[data-building-project-step="3"]').click()
  const readyGoal = {
    ...state,
    buildings: state.buildings.map((item) =>
      item.id === 3
        ? { ...item, allowed: true, state: 0, missingPrerequisites: [] }
        : { ...item, built: true },
    ),
  }
  view.setState(readyGoal)
  view.menu.update(readyGoal)
  view.sheet.querySelector('[data-building-action]').click()
  const doneGoal = {
    ...readyGoal,
    buildings: readyGoal.buildings.map((item) =>
      item.id === 3 ? { ...item, built: true } : item,
    ),
  }
  view.setState(doneGoal)
  view.menu.update(doneGoal)
  expect(view.notify).toHaveBeenCalledWith('Bâtiment construit · Château')

  view.menu.cancel()
  await view.menu.open()
  expect(view.sheet.dataset.buildingView).toBe('list')
})

it('uses fallback artwork when building image fails, preserves lockedOpen and ignores disconnected changes', async () => {
  class FallbackOnlyImage {
    constructor() {
      this.naturalWidth = 0
      this.complete = true
      this.onload = null
      this.onerror = null
    }
    set src(url) {
      this._src = url
      this.naturalWidth = url.includes('town-hall.png') ? 64 : 0
    }
    get src() {
      return this._src
    }
  }
  vi.stubGlobal('Image', FallbackOnlyImage)

  const state = sampleTownState({
    armyTownId: null,
    buildings: [
      {
        id: 1,
        key: undefined,
        name: 'Mystère',
        description: '',
        built: false,
        allowed: true,
        state: 0,
        cost: [0, 0, 0, 0, 0, 0, 100],
      },
      {
        id: 2,
        key: 'core:castle',
        name: 'Château',
        description: 'Mur',
        built: false,
        allowed: false,
        state: 8,
        missingPrerequisites: [1],
        cost: [0, 0, 0, 0, 0, 0, 5000],
      },
    ],
  })
  const view = await mountTownMenu({ initialState: state })
  expect(view.menu.warm({ mode: 'town' })).toHaveLength(8)
  await view.menu.open()
  expect(
    view.body.querySelector('.building-card-image').getAttribute('src'),
  ).toContain('town-hall.png')

  const locked = view.body.querySelector('.building-locked')
  locked.open = true
  locked.dispatchEvent(new Event('toggle'))
  view.setState({ ...state, turn: false })
  view.menu.update({ ...state, turn: false })
  view.setState({ ...state, turn: true })
  view.menu.update({ ...state, turn: true })
  expect(view.body.querySelector('.building-locked').open).toBe(true)

  const panel = view.body.querySelector('.building-menu')
  panel.dispatchEvent(new Event('change', { bubbles: true }))
  const select = view.body.querySelector('[data-building-category]')
  select.value = 'Spéciaux'
  select.dispatchEvent(new Event('change', { bubbles: true }))
  panel.remove()
  await Promise.resolve()
  expect(view.body.querySelector('.building-menu')).toBeNull()
})

it('handles back focus with visible tile rects, hidden ResizeObserver, detached body and inert buttons', async () => {
  const view = await mountTownMenu({
    initialState: sampleTownState({ armyTownId: null }),
  })
  await view.menu.open()

  const tile = view.body.querySelector('[data-building-id="3"]')
  tile.click()
  view.sheet.querySelector('[data-building-prerequisite="10"]').click()
  const extraButton = document.createElement('button')
  extraButton.type = 'button'
  view.body.querySelector('.building-menu').append(extraButton)
  extraButton.click()

  view.menu.back()
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
    new DOMRect(0, 0, 40, 40),
  ])
  expect(view.menu.back()).toBe(true)
  expect(document.activeElement.dataset.buildingId).toBe('3')

  const app = view.body.closest('#mobile-app')
  app.dataset.sheet = 'other'
  MockResizeObserver.callbacks.forEach((callback) => callback())
  app.dataset.sheet = 'build'
  view.sheet.hidden = true
  MockResizeObserver.callbacks.forEach((callback) => callback())

  const { createTownBuildingMenu } =
    await import('../../web/town-building-menu.mjs')
  const detachedBody = document.createElement('div')
  document.body.append(detachedBody)
  const detached = createTownBuildingMenu({
    body: detachedBody,
    getState: () => sampleTownState({ buildings: undefined }),
    asset: (name) => name,
    backButton: document.createElement('button'),
    canOpen: () => true,
    openSheet: vi.fn(),
    closeSheet: vi.fn(),
    command: vi.fn(),
    notify: vi.fn(),
  })
  await detached.open()
  expect(detached.cancel()).toBeNull()
})

it('handles stale clicks after state drift, missing buildings list and locked details sync', async () => {
  const { nextBuildingPrerequisite } =
    await import('../../web/town-building-menu.mjs')
  expect(
    nextBuildingPrerequisite(
      {},
      { id: 1, state: 8, missingPrerequisites: [2] },
    ),
  ).toBeUndefined()

  const view = await mountTownMenu()
  await view.menu.open()
  const locked = view.body.querySelector('.building-locked')
  locked.open = true
  view.body.querySelector('[data-building-tab="unbuilt"]').click()
  expect(view.body.querySelector('.building-locked').open).toBe(false)
  view.body.replaceChildren()
  view.menu.update(sampleTownState({ turn: false }))
  view.menu.update(sampleTownState({ turn: true }))

  view.body.querySelector('[data-building-id="3"]').click()
  const stepButton = view.body.querySelector(
    '[data-building-project-step="10"]',
  )
  view.setState(
    sampleTownState({
      buildings: sampleTownState().buildings.map((item) =>
        item.id === 3 ? { ...item, state: 0, missingPrerequisites: [] } : item,
      ),
    }),
  )
  stepButton.click()
  expect(view.body.querySelector('.building-detail h3').textContent).toBe(
    'Château',
  )

  view.menu.cancel()
  await view.menu.open()
  view.body.querySelector('[data-building-id="10"]').click()
  view.setState(sampleTownState({ turn: false }))
  view.sheet.querySelector('[data-building-action]').click()
  expect(view.command).not.toHaveBeenCalled()

  view.menu.cancel()
  const builtState = sampleTownState({
    mode: 'fort',
    buildings: sampleTownState().buildings.map((item) =>
      item.id === 7 ? { ...item, built: true } : item,
    ),
  })
  view.setState(builtState)
  await view.menu.open({ id: 7 })
  expect(view.body.querySelector('.building-completed')).not.toBeNull()
})
