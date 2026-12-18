import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  ControllableImage,
  MockResizeObserver,
  mountTownMenu,
  restoreImageDecode,
  sampleTownState,
} from './town-building-menu-fixtures.mjs'

afterAll(() => {
  restoreImageDecode()
})

beforeEach(() => {
  vi.useFakeTimers()
  ControllableImage.mode = 'complete'
  ControllableImage.instances = []
  MockResizeObserver.callbacks = []
  vi.stubGlobal('Image', ControllableImage)
  vi.stubGlobal('ResizeObserver', MockResizeObserver)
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

it('shows town investment costs and keeps the selected improvement focused', async () => {
  const improvement = {
    current: 0,
    amount: 1000,
    affordable: true,
    availableToday: true,
    cost: [5, 0, 5, 0, 0, 5, 5000],
  }
  const withImprovement = (changes, turn = true) =>
    sampleTownState({
      turn,
      buildings: sampleTownState().buildings.map((item) => {
        if (item.id !== 10) return item
        return {
          ...item,
          built: true,
          improvement: { ...improvement, ...changes },
        }
      }),
    })
  const view = await mountTownMenu({ initialState: withImprovement() })
  const improve = () => view.body.querySelector('[data-building-improve]')
  const update = (changes, turn) => {
    const state = withImprovement(changes, turn)
    view.setState(state)
    view.menu.update(state)
  }
  await view.menu.open()
  view.body.querySelector('[data-building-tab="built"]').click()
  view.body.querySelector('[data-building-id="10"]').click()
  expect(view.body.textContent.replace(/\s/g, '')).toContain('5000')
  improve().focus()
  improve().click()
  expect(view.command).toHaveBeenCalledWith(116, 10)

  update({ growth: true, current: 7, amount: 7 })
  expect(view.body.textContent).toContain('Croissance hebdomadaire')
  expect(view.body.textContent).toContain('+7 → +14')
  expect(document.activeElement).toBe(improve())

  for (const [changes, turn] of [
    [{ affordable: false }, true],
    [{ availableToday: false }, true],
    [{}, false],
  ]) {
    update(changes, turn)
    expect(improve().disabled).toBe(true)
  }
})

it('navigates project prerequisites, steps, scroll restoration and back()', async () => {
  const state = sampleTownState()
  const view = await mountTownMenu({
    initialState: state,
    width: 800,
    height: 400,
  })
  await view.menu.open()

  view.body.querySelector('.building-list').scrollTop = 73
  view.body.querySelector('[data-building-id="3"]').click()
  expect(view.sheet.dataset.buildingView).toBe('detail')
  expect(view.sheet.dataset.buildingProject).toBe('true')
  expect(view.body.textContent).toContain('Croissance de base des créatures')
  expect(view.body.textContent).toContain('+100 %')

  const projectDetails = view.body.querySelector('.building-project')
  projectDetails.open = false
  projectDetails.dispatchEvent(new Event('toggle'))

  const nextButton = view.sheet.querySelector(
    '[data-building-prerequisite="10"]',
  )
  nextButton.click()
  expect(view.body.querySelector('.building-detail h3').textContent).toBe(
    'Fort',
  )

  const stepCitadel = view.body.querySelector(
    '[data-building-project-step="2"]',
  )
  stepCitadel.focus()
  stepCitadel.click()
  expect(view.body.querySelector('.building-detail h3').textContent).toBe(
    'Citadelle',
  )
  expect(view.body.textContent).toContain('+50 %')

  expect(view.menu.back()).toBe(true)
  expect(view.body.querySelector('.building-detail h3').textContent).toBe(
    'Château',
  )

  view.sheet.querySelector('[data-building-back]').click()
  expect(view.sheet.dataset.buildingView).toBe('list')
  expect(view.body.querySelector('.building-list').scrollTop).toBe(73)

  view.body.querySelector('[data-building-id="3"]').click()
  view.body.querySelector('[data-building-project-step="10"]').click()
  expect(view.body.querySelector('.building-detail h3').textContent).toBe(
    'Fort',
  )

  view.menu.cancel()
  await view.menu.open()
  expect(view.body.querySelector('.building-detail h3').textContent).toBe(
    'Château',
  )

  view.menu.cancel(true)
  await view.menu.open()
  expect(view.sheet.dataset.buildingView).toBe('list')
})

it('builds a building, handles completion, timeout, built view and Grail install', async () => {
  const state = sampleTownState()
  const view = await mountTownMenu({ initialState: state })
  await view.menu.open()

  view.body.querySelector('[data-building-id="3"]').click()
  view.sheet.querySelector('[data-building-prerequisite="10"]').click()

  const buildButton = view.sheet.querySelector('[data-building-action]')
  buildButton.focus()
  buildButton.click()
  expect(view.command).toHaveBeenCalledWith(8, 10)
  expect(view.sheet.querySelector('[data-building-action]').disabled).toBe(true)
  expect(view.sheet.querySelector('[data-building-action]').textContent).toBe(
    'Construction en cours…',
  )

  await vi.advanceTimersByTimeAsync(8000)
  expect(view.notify).toHaveBeenCalledWith('Construction non confirmée.')

  view.sheet.querySelector('[data-building-action]').click()
  const builtState = sampleTownState({
    buildings: state.buildings.map((item) =>
      item.id === 10 || item.id === 3 ? { ...item, built: true } : item,
    ),
  })
  view.setState(builtState)
  view.menu.update(builtState)
  expect(view.notify).toHaveBeenCalledWith('Bâtiment construit · Fort')
  expect(view.body.querySelector('.building-detail h3').textContent).toBe(
    'Château',
  )

  const viewButton = view.sheet.querySelector('[data-building-action]')
  expect(viewButton.textContent).toBe('Voir')
  viewButton.click()
  expect(view.closeSheet).toHaveBeenCalledOnce()
  expect(view.command).toHaveBeenCalledWith(39, 3)

  view.menu.back()
  view.body.querySelector('[data-building-grail]').click()
  expect(view.sheet.querySelector('[data-building-action]').textContent).toBe(
    'Installer le Graal',
  )
  view.sheet.querySelector('[data-building-action]').click()
  expect(view.command).toHaveBeenCalledWith(8, 8)
  expect(view.closeSheet).toHaveBeenCalledTimes(2)
})

it('renders unlock route in fort mode, variant descriptions, creature benefit and state reasons', async () => {
  const fortState = sampleTownState({
    mode: 'fort',
    buildings: sampleTownState().buildings.map((item) =>
      item.id === 8 ? { ...item, allowed: false, state: 4 } : item,
    ),
  })
  const view = await mountTownMenu({
    initialState: fortState,
    width: 390,
    height: 844,
  })
  await view.menu.open({ id: 999, name: 'Missing' })
  expect(view.openSheet).not.toHaveBeenCalled()

  await view.menu.open({ id: 7, name: 'Piquier' })
  expect(view.openSheet).toHaveBeenCalledOnce()
  expect(view.body.textContent).toContain('Piquier')
  expect(view.body.textContent).toContain('déjà construit aujourd’hui')
  expect(view.menu.back()).toBe(false)

  view.sheet.querySelector('[data-building-back]').click()
  expect(view.closeSheet).toHaveBeenCalledOnce()

  const completedFort = sampleTownState({
    mode: 'fort',
    buildings: fortState.buildings.map((item) =>
      item.id === 7 ? { ...item, built: true } : item,
    ),
  })
  view.setState(completedFort)
  view.menu.update(completedFort)
  expect(view.sheet.dataset.buildingCompleted).toBe('true')
  expect(view.body.textContent).toContain('Créature débloquée')
  expect(view.menu.cancel()).toEqual({ id: 7, name: 'Piquier' })

  const townView = await mountTownMenu({
    initialState: sampleTownState({
      armyTownId: null,
      buildings: fortState.buildings,
    }),
  })
  await townView.menu.open()
  townView.body.querySelector('[data-building-tab="built"]').click()
  townView.body.querySelector('[data-building-id="4"]').click()
  expect(townView.body.textContent).toContain('Effets selon la variante')

  townView.menu.back()
  townView.body.querySelector('[data-building-tab="unbuilt"]').click()
  townView.body.querySelector('[data-building-grail]').click()
  expect(townView.body.textContent).toContain('Graal')

  townView.backButton.focus()
  townView.menu.back()
  expect(townView.sheet.dataset.buildingView).toBe('list')

  const offTurn = sampleTownState({ turn: false })
  townView.setState(offTurn)
  townView.menu.update(offTurn)
  townView.body.querySelector('[data-building-id="1"]').click()
  expect(townView.body.textContent).toContain('Disponible à ton tour')
  expect(townView.sheet.querySelector('[data-building-action]').disabled).toBe(
    true,
  )
  townView.sheet.querySelector('[data-building-action]').click()
  townView.body.querySelector('.building-detail').click()

  townView.setState(sampleTownState({ mode: 'map' }))
  townView.body.querySelector('.building-detail h3').click()
})

it('ignores a construction action left over after the engine changes screens', async () => {
  const view = await mountTownMenu()
  await view.menu.open()
  view.body.querySelector('[data-building-id="1"]').click()
  const build = view.sheet.querySelector('[data-building-action]')
  expect(build.disabled).toBe(false)
  view.setState(sampleTownState({ mode: 'map' }))
  build.click()
  expect(view.command).not.toHaveBeenCalled()
  expect(view.closeSheet).not.toHaveBeenCalled()
})

it('replaces construction with the building visit action after engine confirmation', async () => {
  const initialState = sampleTownState({
    buildings: sampleTownState().buildings.map((item) =>
      item.id === 1
        ? { ...item, name: 'Tour & <Étoile> "d’or" \'rare\'' }
        : item,
    ),
  })
  const view = await mountTownMenu({ initialState })
  await view.menu.open()
  view.body.querySelector('[data-building-id="1"]').click()
  expect(view.body.querySelector('.building-detail h3').textContent).toBe(
    'Tour & <Étoile> "d’or" \'rare\'',
  )
  const build = view.sheet.querySelector('[data-building-action]')
  build.click()
  expect(view.command).toHaveBeenCalledExactlyOnceWith(8, 1)
  const completedState = {
    ...initialState,
    buildings: initialState.buildings.map((item) =>
      item.id === 1 ? { ...item, allowed: false, built: true, state: 2 } : item,
    ),
  }
  view.setState(completedState)
  view.menu.update(completedState)
  const visit = view.sheet.querySelector('[data-building-action]')
  expect(visit.disabled).toBe(false)
  expect(visit.textContent).toBe('Voir')
  expect(view.notify).toHaveBeenCalledWith(
    'Bâtiment construit · Tour & <Étoile> "d’or" \'rare\'',
  )
  visit.click()
  expect(view.closeSheet).toHaveBeenCalledOnce()
  expect(view.command).toHaveBeenLastCalledWith(39, 1)
})

it('clears a stale remembered project when reopening after external build', async () => {
  const state = sampleTownState()
  const view = await mountTownMenu({ initialState: state })
  await view.menu.open()
  view.body.querySelector('[data-building-id="3"]').click()
  view.sheet.querySelector('[data-building-prerequisite="10"]').click()
  view.menu.cancel()

  const alreadyBuilt = sampleTownState({
    buildings: state.buildings.map((item) =>
      item.id === 3 ? { ...item, built: true } : item,
    ),
  })
  view.setState(alreadyBuilt)
  await view.menu.open()
  expect(view.sheet.dataset.buildingView).toBe('list')
})
