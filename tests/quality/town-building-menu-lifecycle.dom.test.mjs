import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  ControllableImage,
  MockResizeObserver,
  restoreImageDecode,
  sampleTownState,
} from './town-building-menu-fixtures.mjs'
import { openTownMenu } from './town-menu-player-fixtures.mjs'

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

function replaceBuilding(state, buildingId, changes) {
  return {
    ...state,
    buildings: state.buildings.map((building) =>
      building.id === buildingId ? { ...building, ...changes } : building,
    ),
  }
}

it('drops an unlock request if there is another sheet by the time its artwork finishes', async () => {
  ControllableImage.mode = 'never'
  let canOpen = true
  const view = await openTownMenu({
    initialState: sampleTownState({ mode: 'fort' }),
    canOpen: () => canOpen,
  })
  const route = { id: 7, name: 'Piquier' }
  const opening = view.menu.open(route)
  canOpen = false
  await vi.advanceTimersByTimeAsync(1600)
  await opening
  expect(view.openSheet).not.toHaveBeenCalled()
  expect(view.sheet.dataset.buildingView).toBeUndefined()

  canOpen = true
  const retry = view.menu.open(route)
  await vi.advanceTimersByTimeAsync(1600)
  await retry
  expect(view.openSheet).toHaveBeenCalledOnce()
  expect(view.title('Caserne')).toBeTruthy()
})

it('discards an old preload after cancelling and opening a different town', async () => {
  ControllableImage.mode = 'never'
  const view = await openTownMenu()
  const previous = view.menu.open()
  await vi.advanceTimersByTimeAsync(800)
  view.menu.cancel()
  view.setState(sampleTownState({ armyTownId: 8, townName: 'Erathia' }))
  const current = view.menu.open()
  await vi.advanceTimersByTimeAsync(800)
  await previous
  expect(view.openSheet).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(800)
  await current
  expect(view.openSheet).toHaveBeenCalledOnce()
  expect(view.sheet.dataset.buildingView).toBe('list')
})

it('keeps an unfinished project in its own town across sheet closures', async () => {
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

it('ignores a prerequisite action when the engine has already built it', async () => {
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

it('ignores a project step removed by the engine before the displayed route updates', async () => {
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

it('keeps the previous accordion state during a detached native sheet update', async () => {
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

it('waits for the dwelling built from recruitment and keeps the selected creature as the return route', async () => {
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
  await vi.advanceTimersByTimeAsync(8000)
  expect(view.notify).toHaveBeenCalledOnce()
  expect(view.menu.cancel()).toEqual(route)
})

it('clears construction feedback on close even if native confirmation arrives later', async () => {
  const initialState = sampleTownState()
  const view = await openTownMenu({ initialState })
  await view.menu.open()
  await view.openBuilding('Guilde des mages 1')
  await view.player.press('Construire')
  expect(view.command).toHaveBeenCalledExactlyOnceWith(8, 1)
  view.menu.cancel()
  expect(view.player.findButton(/^Constru(?:ire|ction en cours)/u)).toBeNull()
  await vi.advanceTimersByTimeAsync(8000)
  expect(view.notify).not.toHaveBeenCalled()

  view.setState(replaceBuilding(initialState, 1, { built: true, state: 2 }))
  await view.menu.open()
  await view.openStep(/^Construits/u)
  expect(view.tile('Guilde des mages 1')).toBeTruthy()
  expect(view.notify).not.toHaveBeenCalled()
})
