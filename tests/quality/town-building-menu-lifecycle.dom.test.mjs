import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mjs'
import {
  ControllableImage,
  MockResizeObserver,
  mountTownMenu,
  restoreImageDecode,
  sampleTownState,
} from './town-building-menu-fixtures.mjs'

let limits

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

const castleProject = '[data-building-id="3"]'
const fortPrerequisite = '[data-building-prerequisite="10"]'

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
  const view = await mountTownMenu({
    initialState: sampleTownState({ mode: 'fort' }),
    canOpen: () => canOpen,
  })
  const route = { id: 7, name: 'Piquier' }
  const opening = view.menu.open(route)
  canOpen = false
  limits[0].expire()
  await opening
  expect(view.openSheet).not.toHaveBeenCalled()
  expect(view.sheet.dataset.buildingView).toBeUndefined()

  canOpen = true
  const retry = view.menu.open(route)
  limits[1].expire()
  await retry
  expect(view.openSheet).toHaveBeenCalledOnce()
  expect(view.body.querySelector('.building-detail h3').textContent).toBe(
    'Caserne',
  )
})

it('discards an old preload after cancelling and opening a different town', async () => {
  ControllableImage.mode = 'never'
  const view = await mountTownMenu()
  const previous = view.menu.open()
  view.menu.cancel()
  view.setState(sampleTownState({ armyTownId: 8, townName: 'Erathia' }))
  const current = view.menu.open()
  expect(limits.map((limit) => limit.duration)).toEqual([1600, 1600])
  limits[0].expire()
  await previous
  expect(view.openSheet).not.toHaveBeenCalled()
  limits[1].expire()
  await current
  expect(view.openSheet).toHaveBeenCalledOnce()
  expect(view.sheet.dataset.buildingView).toBe('list')
})

it('opens once when the artwork is ready and ignores its later loading limit', async () => {
  ControllableImage.mode = 'never'
  const view = await mountTownMenu()
  const opening = view.menu.open()
  for (const image of ControllableImage.instances) image.onload?.()
  await opening
  expect(view.openSheet).toHaveBeenCalledOnce()
  limits[0].expire()
  await vi.advanceTimersByTimeAsync(0)
  expect(view.openSheet).toHaveBeenCalledOnce()
})

it('keeps an unfinished project in its own town across sheet closures', async () => {
  const initialState = sampleTownState()
  const view = await mountTownMenu({ initialState })
  await view.menu.open()
  view.body.querySelector(castleProject).click()
  view.sheet.querySelector(fortPrerequisite).click()
  view.menu.cancel()

  view.setState(sampleTownState({ armyTownId: 8, townName: 'Erathia' }))
  await view.menu.open()
  expect(view.sheet.dataset.buildingView).toBe('list')
  view.menu.cancel()

  view.setState(initialState)
  await view.menu.open()
  expect(view.body.querySelector('.building-detail h3').textContent).toBe(
    'Château',
  )
  expect(view.sheet.querySelector(fortPrerequisite)).not.toBeNull()
})

it('ignores a prerequisite action when the engine has already built it', async () => {
  const initialState = sampleTownState()
  const view = await mountTownMenu({ initialState })
  await view.menu.open()
  view.body.querySelector(castleProject).click()
  const obsoletePrerequisite = view.sheet.querySelector(fortPrerequisite)
  const newState = replaceBuilding(initialState, 10, { built: true, state: 2 })
  view.setState(newState)
  obsoletePrerequisite.click()
  expect(view.body.querySelector('.building-detail h3').textContent).toBe(
    'Château',
  )
  expect(view.command).not.toHaveBeenCalled()

  view.menu.update(newState)
  expect(view.sheet.querySelector(fortPrerequisite)).toBeNull()
  expect(
    view.sheet.querySelector('[data-building-prerequisite="2"]'),
  ).not.toBeNull()
})

it('ignores a project step removed by the engine before the displayed route updates', async () => {
  const initialState = sampleTownState()
  const view = await mountTownMenu({ initialState })
  await view.menu.open()
  view.body.querySelector(castleProject).click()
  const fortStep = view.body.querySelector('[data-building-project-step="10"]')
  const updatedState = replaceBuilding(initialState, 10, {
    built: true,
    state: 2,
  })
  view.setState(updatedState)
  fortStep.click()
  expect(view.body.querySelector('.building-detail h3').textContent).toBe(
    'Château',
  )
  expect(view.command).not.toHaveBeenCalled()

  view.body.querySelector('[data-building-project-step="2"]').click()
  expect(view.body.querySelector('.building-detail h3').textContent).toBe(
    'Citadelle',
  )
})

it('keeps the previous accordion state during a detached native sheet update', async () => {
  const initialState = sampleTownState()
  const view = await mountTownMenu({ initialState })
  await view.menu.open()
  const locked = view.body.querySelector('.building-locked')
  locked.open = true
  locked.dispatchEvent(new Event('toggle'))

  view.sheet.remove()
  locked.open = false
  locked.dispatchEvent(new Event('toggle'))
  view.app.append(view.sheet)
  view.menu.update(replaceBuilding(initialState, 2, { name: 'Citadelle II' }))

  expect(view.body.querySelector('.building-locked').open).toBe(true)
  expect(view.body.textContent).toContain('Citadelle II')
})

it('waits for the dwelling built from recruitment and keeps the selected creature as the return route', async () => {
  const initialState = replaceBuilding(sampleTownState({ mode: 'fort' }), 7, {
    allowed: true,
    state: 0,
  })
  const view = await mountTownMenu({ initialState })
  const route = { id: 7, name: 'Piquier', creature: 1 }
  await view.menu.open(route)
  const submit = view.sheet.querySelector('[data-building-action]')
  submit.click()
  view.sheet.querySelector('[data-building-action]').click()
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
  expect(view.sheet.querySelector('[data-building-action]')).toBeNull()
  await vi.advanceTimersByTimeAsync(8000)
  expect(view.notify).toHaveBeenCalledOnce()
  expect(view.menu.cancel()).toEqual(route)
})

it('clears construction feedback on close even if native confirmation arrives later', async () => {
  const initialState = sampleTownState()
  const view = await mountTownMenu({ initialState })
  await view.menu.open()
  view.body.querySelector('[data-building-id="1"]').click()
  view.sheet.querySelector('[data-building-action]').click()
  expect(view.command).toHaveBeenCalledExactlyOnceWith(8, 1)
  view.menu.cancel()
  expect(view.sheet.querySelector('[data-building-action]')).toBeNull()
  await vi.advanceTimersByTimeAsync(8000)
  expect(view.notify).not.toHaveBeenCalled()

  view.setState(replaceBuilding(initialState, 1, { built: true, state: 2 }))
  await view.menu.open()
  view.body.querySelector('[data-building-tab="built"]').click()
  expect(view.body.querySelector('[data-building-id="1"]')).not.toBeNull()
  expect(view.notify).not.toHaveBeenCalled()
})
