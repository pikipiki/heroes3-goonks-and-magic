import { within } from 'storybook/test'
import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest'
import { required } from '../../src/browser/required-value.mts'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { controlNetworkLimits, passLimits } from './network-limit-fixture.mts'
import {
  ControllableImage,
  MockResizeObserver,
  restoreImageDecode,
  sampleTownState,
} from './town-building-menu-fixtures.mts'
import { openTownMenu } from './town-menu-player-fixtures.mts'

import type { ConstructionBuilding } from '../../src/browser/town-building-model.mts'
import type { NetworkLimit } from './network-limit-fixture.types.mts'
import type { TownFixtureState } from './town-building-menu-fixtures.types.mts'

let limits: NetworkLimit[]

beforeEach(() => {
  vi.useFakeTimers()
  limits = controlNetworkLimits()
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

function replaceBuilding(
  state: TownFixtureState,
  buildingId: number,
  changes: Partial<ConstructionBuilding>,
): TownFixtureState {
  return {
    ...state,
    buildings: state.buildings.map((building) =>
      building.id === buildingId ? { ...building, ...changes } : building,
    ),
  }
}

it('drops an unlock request if there is another sheet by the time its artwork finishes', async (): Promise<void> => {
  ControllableImage.mode = 'never'

  let canOpen = true
  const view = await openTownMenu({
    initialState: sampleTownState({ mode: 'fort' }),
    canOpen: () => canOpen,
  })
  const route = { id: 7, name: 'Piquier' }
  const opening = view.menu.open(route)

  canOpen = false
  required(limits[0], 'town loading limit').expire()
  await opening

  expect(view.openSheet).not.toHaveBeenCalled()
  expect(view.sheet.dataset.buildingView).toBeUndefined()

  canOpen = true

  const retry = view.menu.open(route)

  required(limits[1], 'town loading limit').expire()
  await retry

  expect(view.openSheet).toHaveBeenCalledOnce()
  expect(view.title('Caserne')).toBeTruthy()
})

it('discards an old preload after cancelling and opening a different town', async (): Promise<void> => {
  ControllableImage.mode = 'never'

  const view = await openTownMenu()
  const previous = view.menu.open()

  view.menu.cancel()
  view.setState(sampleTownState({ armyTownId: 8, townName: 'Erathia' }))

  const current = view.menu.open()

  expect(limits.map((limit) => limit.duration)).toEqual([1600, 1600])

  required(limits[0], 'town loading limit').expire()
  await previous

  expect(view.openSheet).not.toHaveBeenCalled()

  required(limits[1], 'town loading limit').expire()
  await current

  expect(view.openSheet).toHaveBeenCalledOnce()
  expect(view.sheet.dataset.buildingView).toBe('list')
})

it('opens once when the artwork is ready and ignores its later loading limit', async (): Promise<void> => {
  ControllableImage.mode = 'never'

  const view = await openTownMenu()
  const opening = view.menu.open()

  for (const image of ControllableImage.instances) image.onload?.()

  await opening

  expect(view.openSheet).toHaveBeenCalledOnce()

  required(limits[0], 'town loading limit').expire()
  await vi.advanceTimersByTimeAsync(0)

  expect(view.openSheet).toHaveBeenCalledOnce()
})

it('keeps an unfinished project in its own town across sheet closures', async (): Promise<void> => {
  const initialState = sampleTownState()
  const view = await openTownMenu({ initialState })

  await view.menu.open()
  await view.openBuilding('Château')
  await view.player.press('Aller à Fort ›')
  view.menu.cancel()

  view.setState(sampleTownState({ armyTownId: 8, townName: 'Erathia' }))
  await view.menu.open()

  expect(view.sheet.dataset.buildingView).toBe('list')

  view.menu.cancel()

  view.setState(initialState)
  await view.menu.open()

  expect(view.title('Château')).toBeTruthy()
  expect(view.player.button('Aller à Fort ›')).toBeTruthy()
})

it('ignores a prerequisite action when the engine has already built it', async (): Promise<void> => {
  const initialState = sampleTownState()
  const view = await openTownMenu({ initialState })

  await view.menu.open()
  await view.openBuilding('Château')

  const obsoletePrerequisite = view.player.button('Aller à Fort ›')
  const newState = replaceBuilding(initialState, 10, { built: true, state: 2 })

  view.setState(newState)
  await view.player.user.click(obsoletePrerequisite)

  expect(view.title('Château')).toBeTruthy()
  expect(view.command).not.toHaveBeenCalled()

  view.menu.update(newState)

  expect(view.player.findButton('Aller à Fort ›')).toBeNull()
  expect(view.player.button('Aller à Citadelle ›')).toBeTruthy()
})

it('ignores a project step removed by the engine before the displayed route updates', async (): Promise<void> => {
  const initialState = sampleTownState()
  const view = await openTownMenu({ initialState })

  await view.menu.open()
  await view.openBuilding('Château')

  const fortStep = view.step('Fort')
  const updatedState = replaceBuilding(initialState, 10, {
    built: true,
    state: 2,
  })

  view.setState(updatedState)
  await view.player.user.click(fortStep)

  expect(view.title('Château')).toBeTruthy()
  expect(view.command).not.toHaveBeenCalled()

  await view.openStep('Citadelle')

  expect(view.title('Citadelle')).toBeTruthy()
})

it('keeps the previous accordion state during a detached native sheet update', async (): Promise<void> => {
  const initialState = sampleTownState()
  const view = await openTownMenu({ initialState })

  await view.menu.open()
  await view.player.user.click(view.lockedGroup())

  expect(view.lockedGroupOpen()).toBe(true)

  view.sheet.remove()
  view.lockedGroup().click()

  expect(view.lockedGroupOpen()).toBe(false)

  view.app.append(view.sheet)
  view.menu.update(replaceBuilding(initialState, 2, { name: 'Citadelle II' }))

  expect(view.lockedGroupOpen()).toBe(true)
  expect(view.body.textContent).toContain('Citadelle II')
})

it('waits for the dwelling built from recruitment and keeps the selected creature as the return route', async (): Promise<void> => {
  const initialState = replaceBuilding(sampleTownState({ mode: 'fort' }), 7, {
    allowed: true,
    state: 0,
  })
  const view = await openTownMenu({ initialState })
  const route = { id: 7, name: 'Piquier', creature: 1 }

  await view.menu.open(route)
  await view.player.press('Construire')
  await view.player.press('Construction en cours…')

  expect(view.command).toHaveBeenCalledExactlyOnceWith(8, 7)
  expect(view.sheet.dataset.buildingCompleted).toBe('false')

  const confirmedState = replaceBuilding(initialState, 7, {
    allowed: false,
    built: true,
    state: 2,
  })

  view.setState(confirmedState)
  view.menu.update(confirmedState)

  expect(view.notify).toHaveBeenCalledExactlyOnceWith(
    'Bâtiment construit · Caserne',
  )
  expect(view.sheet.dataset.buildingCompleted).toBe('true')
  expect(view.body.textContent).toContain('Créature débloquée · Piquier')
  expect(view.player.findButton(/^Constru/u)).toBeNull()

  await passLimits(limits)
  await vi.advanceTimersByTimeAsync(0)

  expect(view.notify).toHaveBeenCalledOnce()
  expect(view.menu.cancel()).toEqual(route)
})

it('clears construction feedback on close even if native confirmation arrives later', async (): Promise<void> => {
  const initialState = sampleTownState()
  const view = await openTownMenu({ initialState })

  await view.menu.open()
  await view.openBuilding('Guilde des mages 1')
  await view.player.press('Construire')

  expect(view.command).toHaveBeenCalledExactlyOnceWith(8, 1)

  view.menu.cancel()

  expect(view.player.findButton(/^Constru(?:ire|ction en cours)/u)).toBeNull()

  await passLimits(limits)
  await vi.advanceTimersByTimeAsync(0)

  expect(view.notify).not.toHaveBeenCalled()

  view.setState(replaceBuilding(initialState, 1, { built: true, state: 2 }))
  await view.menu.open()
  await view.openStep(/^Construits/u)

  expect(view.tile('Guilde des mages 1')).toBeTruthy()
  expect(view.notify).not.toHaveBeenCalled()
})

it('keeps a project usable when the engine no longer lists its buildings', async (): Promise<void> => {
  const initialState = sampleTownState()

  const without: (removed: number) => TownFixtureState = (removed) => ({
    ...initialState,
    buildings: initialState.buildings.filter((item) => item.id !== removed),
  })

  const view = await openTownMenu({ initialState })

  await view.menu.open()
  await view.openBuilding('Château')
  view.setState(without(3))
  await view.player.press('Aller à Fort ›')

  expect(view.title('Château')).toBeTruthy()

  view.setState(initialState)
  await view.player.press('Aller à Fort ›')

  expect(view.step('Citadelle')).toBeTruthy()

  view.menu.update(without(2))

  expect(view.title('Fort')).toBeTruthy()
  expect(within(view.body).queryByRole('tab', { name: 'Citadelle' })).toBeNull()
})

it('lists a constructed building that only has a description', async (): Promise<void> => {
  const initialState = replaceBuilding(sampleTownState(), 11, { built: true })
  const view = await openTownMenu({ initialState })

  await view.menu.open()
  await view.openStep(/^Construits/u)

  const describedBuilding = view.tile('Bâtiment sans nom')

  if (describedBuilding === null) {
    throw new Error('Missing described building tile')
  }

  expect(describedBuilding.textContent).not.toContain('variantes')
})
