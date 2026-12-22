import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mjs'
import {
  ControllableImage,
  MockResizeObserver,
  loadTownBuildingMenuModule,
  mountTownMenu,
  restoreImageDecode,
  sampleTownState,
} from './town-building-menu-fixtures.mjs'

let nextBuildingPrerequisite

beforeAll(async () => {
  ;({ nextBuildingPrerequisite } = await loadTownBuildingMenuModule())
})

afterAll(() => {
  restoreImageDecode()
})

beforeEach(() => {
  vi.useFakeTimers()
  ControllableImage.mode = 'onload'
  ControllableImage.instances = []
  MockResizeObserver.callbacks = []
  vi.stubGlobal('Image', ControllableImage)
  vi.stubGlobal('ResizeObserver', MockResizeObserver)
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    callback(0)
    return 1
  })
  window.goonkAssetURLs = {
    'resource-gold': '/img/gold.png',
    'resource-wood': '/img/wood.png',
  }
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  delete window.goonkAssetURLs
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

it('computes prerequisite ordering and warms/caches town building art', async () => {
  const state = sampleTownState()
  expect(nextBuildingPrerequisite(state, null)).toBeUndefined()
  expect(nextBuildingPrerequisite(state, state.buildings[0])).toBeUndefined()
  expect(nextBuildingPrerequisite(state, state.buildings[3])).toBeUndefined()
  expect(nextBuildingPrerequisite(state, state.buildings[2]).id).toBe(10)

  const ranked = sampleTownState({
    buildings: [
      {
        id: 1,
        key: 'core:a',
        name: 'A',
        state: 7,
        allowed: false,
        built: false,
      },
      {
        id: 2,
        key: 'core:b',
        name: 'B',
        state: 5,
        allowed: false,
        built: false,
      },
      {
        id: 3,
        key: 'core:c',
        name: 'C',
        state: 6,
        allowed: false,
        built: false,
        missingPrerequisites: [1],
      },
      {
        id: 4,
        key: 'core:d',
        name: 'D',
        state: 8,
        allowed: false,
        built: false,
        missingPrerequisites: [1, 2, 3],
      },
    ],
  })
  expect(nextBuildingPrerequisite(ranked, ranked.buildings[3]).id).toBe(2)

  ControllableImage.mode = 'complete'
  const view = await mountTownMenu({ initialState: state })
  expect(view.menu.warm({ mode: 'map' })).toEqual([])
  const firstWarm = view.menu.warm(state)
  expect(firstWarm.length).toBeGreaterThan(0)
  expect(view.menu.warm(state)).toBe(firstWarm)
  expect(view.menu.artURL(state, state.buildings[8])).toContain('townHall')
  expect(view.menu.artURL(state, state.buildings[10])).toContain(
    'town-hall.png',
  )
  expect(view.menu.artURL(state, state.buildings[10])).toContain(
    'town-hall.png',
  )
})

it('handles open guards, slow preload timeout, tabs, category filter and empty states', async () => {
  ControllableImage.mode = 'never'
  const limits = controlNetworkLimits()
  let allowOpen = false
  const view = await mountTownMenu({
    canOpen: () => allowOpen,
    language: 'en',
  })
  await view.menu.open()
  expect(view.openSheet).not.toHaveBeenCalled()

  allowOpen = true
  const firstOpen = view.menu.open()
  const duplicateOpen = view.menu.open()
  await vi.advanceTimersByTimeAsync(1600)
  expect(view.openSheet).not.toHaveBeenCalled()
  expect(limits.map((limit) => limit.duration)).toEqual([1600])
  limits[0].expire()
  await Promise.all([firstOpen, duplicateOpen])
  expect(view.openSheet).toHaveBeenCalledWith('build', 'Bâtiments')
  expect(view.sheet.dataset.buildingView).toBe('list')

  const locked = view.body.querySelector('.building-locked')
  expect(locked).toBeTruthy()
  locked.open = true
  locked.dispatchEvent(new Event('toggle'))

  const categorySelect = view.body.querySelector('[data-building-category]')
  view.body.querySelector('.building-list').scrollTop = 73
  categorySelect.value = 'Économie'
  categorySelect.dispatchEvent(new Event('change', { bubbles: true }))
  await Promise.resolve()
  expect(view.body.textContent).toContain('No buildings in this category.')
  expect(view.body.querySelector('.building-list').scrollTop).toBe(0)

  categorySelect.value = ''
  categorySelect.dispatchEvent(new Event('change', { bubbles: true }))
  await Promise.resolve()

  const builtTab = view.body.querySelector('[data-building-tab="built"]')
  builtTab.click()
  expect(view.body.textContent).toContain('2 variantes')

  view.setState(sampleTownState({ buildings: [], turn: false }))
  view.menu.update(sampleTownState({ buildings: [], turn: false }))
  expect(view.body.textContent).toContain('No buildings constructed yet.')

  view.body.querySelector('[data-building-tab="unbuilt"]').click()
  expect(view.body.textContent).toContain('Available on your turn')
  expect(view.body.textContent).toContain(
    'All buildings are already constructed.',
  )
})

it('cancels pending open, handles townName change, ResizeObserver and missing grail', async () => {
  ControllableImage.mode = 'never'
  const limits = controlNetworkLimits()
  const view = await mountTownMenu()
  const pendingOpen = view.menu.open()
  view.menu.cancel()
  limits[0].expire()
  await pendingOpen
  expect(view.openSheet).not.toHaveBeenCalled()

  const switchedOpen = view.menu.open()
  view.setState(sampleTownState({ townName: 'Erathia' }))
  limits[1].expire()
  await switchedOpen
  expect(view.openSheet).not.toHaveBeenCalled()

  ControllableImage.mode = 'onerror'
  const errorView = await mountTownMenu()
  const openPromise = errorView.menu.open()
  await Promise.resolve()
  await Promise.resolve()
  await openPromise
  expect(errorView.openSheet).toHaveBeenCalledOnce()

  const grailButton = errorView.body.querySelector('[data-building-grail]')
  errorView.setState(
    sampleTownState({
      buildings: sampleTownState().buildings.filter(
        (item) => item.key !== 'core:grail',
      ),
    }),
  )
  grailButton.click()
  expect(errorView.sheet.dataset.buildingView).toBe('list')

  errorView.setState(sampleTownState({ turn: false }))
  MockResizeObserver.callbacks.forEach((callback) => callback())
  expect(errorView.body.textContent).toContain('Disponible à ton tour')

  errorView.sheet.hidden = true
  MockResizeObserver.callbacks.forEach((callback) => callback())
  expect(errorView.menu.back()).toBe(false)
})
