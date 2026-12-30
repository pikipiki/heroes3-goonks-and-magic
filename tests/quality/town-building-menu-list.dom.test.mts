import { within } from 'storybook/test'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from 'vitest'
import { required } from '../../src/browser/required-value.mts'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { createBuildingArtwork } from '../../web/town-building-artwork.mjs'
import { chooseOption, materialField } from './mobile-user-fixtures.mts'
import { controlNetworkLimits } from './network-limit-fixture.mts'
import {
  ControllableImage,
  MockResizeObserver,
  loadTownBuildingMenuModule,
  restoreImageDecode,
  sampleTownState,
} from './town-building-menu-fixtures.mts'
import { openTownMenu } from './town-menu-player-fixtures.mts'

import type { TownMenuModule } from './town-building-menu-fixtures.types.mts'

declare const window: {
  goonkAssetURLs?: Record<string, string>
}

let nextBuildingPrerequisite: TownMenuModule['nextBuildingPrerequisite']

beforeAll(async (): Promise<void> => {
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
  vi.stubGlobal(
    'requestAnimationFrame',
    (callback: FrameRequestCallback): number => {
      callback(0)

      return 1
    },
  )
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

it('uses a placeholder until the building image has loaded', async (): Promise<void> => {
  const town = sampleTownState()
  const building = required(town.buildings[0], 'town building')
  const artwork = createBuildingArtwork((filename) => filename)
  const pending = artwork.warm(town)

  const before = artwork.picture(town, building)

  expect(before).toBe('<span class="building-card-image"></span>')

  await Promise.all(pending.map(({ done }) => done))

  const ready = artwork.picture(town, building)

  expect(ready).toMatch(
    /^<img class="building-card-image" src="[^"]+" alt="">$/u,
  )
})

it('renders compatibility costs with loaded icons and omits empty prices', async (): Promise<void> => {
  const town = sampleTownState()
  const building = required(town.buildings[0], 'town building')
  const artwork = createBuildingArtwork((filename) => filename)
  const pending = artwork.warm(town)

  const before = artwork.cost(town, building)

  expect(before).toContain('<span>5 Wood</span>')
  expect(before).toContain('<span>5 Ore</span>')
  expect(artwork.warm(town)).toBe(pending)

  await Promise.all(pending.map(({ done }) => done))

  const ready = artwork.cost(town, building)
  const empty = artwork.cost(town, { cost: [] })

  expect(ready).toContain('aria-label="5 Wood"')
  expect(ready).toMatch(/src="[^"]*resource-wood\.png"/u)
  expect(empty).toBe('')
})

it('warms shared icons before the town reports buildings', async (): Promise<void> => {
  const town = sampleTownState({ buildings: [] })
  const artwork = createBuildingArtwork((filename) => filename)

  const pending = artwork.warm(town)

  expect(pending.length).toBeGreaterThan(0)
  expect(artwork.warm(town)).toBe(pending)

  await Promise.all(pending.map(({ done }) => done))
})

it('computes prerequisite ordering and warms/caches town building art', async (): Promise<void> => {
  const state = sampleTownState()

  expect(nextBuildingPrerequisite(state, null)).toBeUndefined()
  expect(nextBuildingPrerequisite(state, state.buildings[0])).toBeUndefined()
  expect(nextBuildingPrerequisite(state, state.buildings[3])).toBeUndefined()

  const firstPrerequisite = nextBuildingPrerequisite(state, state.buildings[2])

  if (firstPrerequisite === undefined) {
    throw new Error('Missing first building prerequisite')
  }

  expect(firstPrerequisite.id).toBe(10)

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

  const rankedPrerequisite = nextBuildingPrerequisite(
    ranked,
    ranked.buildings[3],
  )

  if (rankedPrerequisite === undefined) {
    throw new Error('Missing ranked building prerequisite')
  }

  expect(rankedPrerequisite.id).toBe(2)

  ControllableImage.mode = 'complete'

  const view = await openTownMenu({ initialState: state })

  expect(view.menu.warm({ mode: 'map' })).toEqual([])

  const firstWarm = view.menu.warm(state)

  expect(firstWarm.length).toBeGreaterThan(0)
  expect(view.menu.warm(state)).toBe(firstWarm)

  if (state.buildings[8] === undefined) {
    throw new Error('Missing building artwork fixture')
  }

  expect(view.menu.artURL(state, state.buildings[8])).toContain('townHall')

  if (state.buildings[10] === undefined) {
    throw new Error('Missing building artwork fixture')
  }

  expect(view.menu.artURL(state, state.buildings[10])).toContain(
    'town-hall.png',
  )
  expect(view.menu.artURL(state, state.buildings[10])).toContain(
    'town-hall.png',
  )
})

it('handles open guards, slow preload timeout, tabs, category filter and empty states', async (): Promise<void> => {
  ControllableImage.mode = 'never'

  const limits = controlNetworkLimits()
  let allowOpen = false
  const view = await openTownMenu({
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

  required(limits[0], 'town loading limit').expire()
  await Promise.all([firstOpen, duplicateOpen])

  expect(view.openSheet).toHaveBeenCalledWith('build', 'Bâtiments')
  expect(view.sheet.dataset.buildingView).toBe('list')

  const locked = view.player.button(/^To unlock/u)

  expect(locked.getAttribute('aria-expanded')).toBe('false')

  await view.player.user.click(locked)

  expect(locked.getAttribute('aria-expanded')).toBe('true')

  const list: () => HTMLElement = () => within(view.body).getByRole('tabpanel')

  const menuPanel = list().closest('.building-menu')

  list().scrollTop = 73
  await chooseOption(await materialField('Building category'), 'Economy')

  expect(view.body.textContent).toContain('No buildings in this category.')
  expect(list().scrollTop).toBe(0)
  expect(list().closest('.building-menu')).toBe(menuPanel)

  await chooseOption(await materialField('Building category'), 'All')

  expect(view.body.textContent).not.toContain('No buildings in this category.')

  await view.openStep(/^Built/u)

  expect(view.body.textContent).toContain('2 variantes')

  view.setState(sampleTownState({ buildings: [], turn: false }))
  view.menu.update(sampleTownState({ buildings: [], turn: false }))

  expect(view.body.textContent).toContain('No buildings constructed yet.')

  await view.openStep(/^To build/u)

  expect(view.body.textContent).toContain('Available on your turn')
  expect(view.body.textContent).toContain(
    'All buildings are already constructed.',
  )
})

it('cancels pending open, handles townName change, ResizeObserver and missing grail', async (): Promise<void> => {
  ControllableImage.mode = 'never'

  const limits = controlNetworkLimits()
  const view = await openTownMenu()
  const pendingOpen = view.menu.open()

  view.menu.cancel()
  required(limits[0], 'town loading limit').expire()
  await pendingOpen

  expect(view.openSheet).not.toHaveBeenCalled()

  const switchedOpen = view.menu.open()

  view.setState(sampleTownState({ townName: 'Erathia' }))
  required(limits[1], 'town loading limit').expire()
  await switchedOpen

  expect(view.openSheet).not.toHaveBeenCalled()

  ControllableImage.mode = 'onerror'

  const errorView = await openTownMenu()
  const openPromise = errorView.menu.open()

  await Promise.resolve()
  await Promise.resolve()
  await openPromise

  expect(errorView.openSheet).toHaveBeenCalledOnce()

  const grailButton = errorView.player.button('Graal')

  errorView.setState(
    sampleTownState({
      buildings: sampleTownState().buildings.filter(
        (item) => item.key !== 'core:grail',
      ),
    }),
  )
  await errorView.player.user.click(grailButton)

  expect(errorView.sheet.dataset.buildingView).toBe('list')

  errorView.setState(sampleTownState({ turn: false }))
  MockResizeObserver.callbacks.forEach((callback) => callback())

  expect(errorView.body.textContent).toContain('Disponible à ton tour')

  errorView.sheet.hidden = true
  MockResizeObserver.callbacks.forEach((callback) => callback())

  expect(errorView.menu.back()).toBe(false)
})
