import { screen, within } from 'storybook/test'
import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest'
import { required } from '../../src/browser/required-value.mts'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  ControllableImage,
  MockResizeObserver,
  restoreImageDecode,
  sampleTownState,
} from './town-building-menu-fixtures.mts'
import { editUnrelatedField, materialField } from './mobile-user-fixtures.mts'
import { openTownMenu } from './town-menu-player-fixtures.mts'

declare const HTMLElement: {
  readonly prototype: {
    getClientRects(): readonly DOMRect[]
  }
  readonly [Symbol.hasInstance]: (value: unknown) => value is HTMLElement
}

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

it('selects project steps directly, sorts tied prerequisites and clears project on goal completion', async (): Promise<void> => {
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
  const view = await openTownMenu({ initialState: state })

  await view.menu.open()

  await view.openBuilding('Château')
  await view.openStep('Fort')

  expect(view.title('Fort')).toBeTruthy()

  await view.openStep('Château')
  await view.player.press('Aller à Fort ›')

  expect(view.title('Fort')).toBeTruthy()

  await view.openStep('Château')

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
  await view.player.press('Construire')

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

it('uses fallback artwork when building image fails, preserves lockedOpen and ignores disconnected changes', async (): Promise<void> => {
  class FallbackOnlyImage {
    declare naturalWidth: number
    declare complete: boolean
    declare onload: (() => void) | null
    declare onerror: (() => void) | null
    declare _src: string

    constructor() {
      this.naturalWidth = 0
      this.complete = true
      this.onload = null
      this.onerror = null
    }
    set src(url: string) {
      this._src = url
      this.naturalWidth = url.includes('town-hall.png') ? 64 : 0
    }
    get src(): string {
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
  const view = await openTownMenu({ initialState: state })

  expect(view.menu.warm({ mode: 'town' })).toHaveLength(8)

  await view.menu.open()

  const [artwork] = within(
    required(view.tile('Mystère'), 'mystery building tile'),
  ).getAllByRole('presentation')

  if (artwork === undefined) {
    throw new Error('Missing building artwork')
  }

  expect(artwork.getAttribute('src')).toContain('town-hall.png')

  await view.player.user.click(view.lockedGroup())
  view.setState({ ...state, turn: false })
  view.menu.update({ ...state, turn: false })
  view.setState({ ...state, turn: true })
  view.menu.update({ ...state, turn: true })

  expect(view.lockedGroupOpen()).toBe(true)

  const panel = view.body.firstElementChild

  if (!(panel instanceof HTMLElement)) {
    throw new Error('Missing building menu panel')
  }

  await editUnrelatedField(view.player.user, panel)

  const category = await materialField(/^Catégorie de bâtiment/u)

  category.focus()
  await view.player.user.keyboard('{Enter}')
  screen.getByRole('option', { name: 'Spéciaux' }).click()
  panel.remove()
  await Promise.resolve()

  expect(view.body.childElementCount).toBe(0)
})

it('handles back focus with visible tile rects, hidden ResizeObserver, detached body and inert buttons', async (): Promise<void> => {
  const view = await openTownMenu({
    initialState: sampleTownState({ armyTownId: null }),
  })

  await view.menu.open()

  await view.openBuilding('Château')
  await view.player.press('Aller à Fort ›')

  const extraButton = document.createElement('button')

  extraButton.type = 'button'
  required(view.body.firstElementChild, 'building controls').append(extraButton)
  await view.player.user.click(extraButton)

  view.menu.back()
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
    new DOMRect(0, 0, 40, 40),
  ])

  expect(view.menu.back()).toBe(true)

  if (!(document.activeElement instanceof HTMLElement)) {
    throw new Error('Missing focused building')
  }

  expect(document.activeElement.dataset.buildingId).toBe('3')

  const { app } = view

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
    canOpen: () => true,
    openSheet: vi.fn(),
    closeSheet: vi.fn(),
    command: vi.fn(),
    notify: vi.fn(),
  })

  await detached.open()

  expect(detached.cancel()).toBeNull()
})

it('handles stale clicks after state drift, missing buildings list and locked details sync', async (): Promise<void> => {
  const { nextBuildingPrerequisite } =
    await import('../../web/town-building-menu.mjs')

  expect(
    nextBuildingPrerequisite(
      {},
      { id: 1, state: 8, missingPrerequisites: [2] },
    ),
  ).toBeUndefined()

  const view = await openTownMenu()

  await view.menu.open()
  await view.player.user.click(view.lockedGroup())

  expect(view.lockedGroupOpen()).toBe(true)

  await view.openStep(/^À construire/u)

  expect(view.lockedGroupOpen()).toBe(false)

  view.body.replaceChildren()
  view.menu.update(sampleTownState({ turn: false }))
  view.menu.update(sampleTownState({ turn: true }))

  await view.openBuilding('Château')

  const stepButton = view.step('Fort')

  view.setState(
    sampleTownState({
      buildings: sampleTownState().buildings.map((item) =>
        item.id === 3 ? { ...item, state: 0, missingPrerequisites: [] } : item,
      ),
    }),
  )
  await view.player.user.click(stepButton)

  expect(view.title('Château')).toBeTruthy()

  view.menu.cancel()
  await view.menu.open()
  await view.openBuilding('Fort')
  view.setState(sampleTownState({ turn: false }))
  await view.player.press('Construire')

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

  const unlockStatus = within(view.sheet).getByText(
    'Créature débloquée',
  ).parentElement

  if (unlockStatus === null) {
    throw new Error('Missing unlocked creature status')
  }

  expect(unlockStatus.getAttribute('role')).toBe('status')
})
