import { screen, within } from 'storybook/test'
import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest'
import { required } from '../../src/browser/required-value.mts'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { controlNetworkLimits, reachLimit } from './network-limit-fixture.mts'
import {
  ControllableImage,
  MockResizeObserver,
  restoreImageDecode,
  sampleTownState,
} from './town-building-menu-fixtures.mts'
import { openTownMenu } from './town-menu-player-fixtures.mts'
import { stubCanvasContext } from './dialog-presentation-fixtures.mts'

import type { Improvement } from '../../src/browser/town-building-model.mts'
import type { ButtonControl } from './mobile-user-fixtures.types.mts'
import type {
  AssetWindow,
  ImprovementState,
  UpdateImprovement,
} from './town-building-menu-detail.dom.test.types.mts'

declare const window: AssetWindow

afterAll(() => {
  restoreImageDecode()
})

beforeEach(() => {
  stubCanvasContext()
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

it('shows town investment costs and keeps the selected improvement focused', async (): Promise<void> => {
  const improvement = {
    current: 0,
    amount: 1000,
    affordable: true,
    availableToday: true,
    cost: [5, 0, 5, 0, 0, 5, 5000],
  }

  const withImprovement: ImprovementState = (changes, turn = true) =>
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

  const view = await openTownMenu({ initialState: withImprovement() })

  const improve: () => ButtonControl = () => view.player.button('Améliorer')

  const update: UpdateImprovement = (changes, turn) => {
    const state = withImprovement(changes, turn)

    view.setState(state)
    view.menu.update(state)
  }

  await view.menu.open()
  await view.player.user.click(
    screen.getByRole('tab', { name: /^Construits/u }),
  )
  await view.openBuilding('Fort')

  if (view.body.textContent === null) {
    throw new Error('Missing town building costs')
  }

  expect(view.body.textContent.replace(/\s/g, '')).toContain('5000')

  await view.player.user.click(improve())

  expect(view.command).toHaveBeenCalledWith(116, 10)

  update({ growth: true, current: 7, amount: 7 })

  expect(view.body.textContent).toContain('Croissance hebdomadaire')
  expect(view.body.textContent).toContain('+7 → +14')
  expect(document.activeElement).toBe(improve())

  for (const [changes, turn] of [
    [{ affordable: false }, true],
    [{ availableToday: false }, true],
    [{}, false],
  ] satisfies [Partial<Improvement>, boolean][]) {
    update(changes, turn)

    expect(improve().disabled).toBe(true)
  }
})

it('navigates project prerequisites, steps, scroll restoration and back()', async (): Promise<void> => {
  const state = sampleTownState()
  const view = await openTownMenu({
    initialState: state,
    width: 800,
    height: 400,
  })

  await view.menu.open()

  const buildingList: () => HTMLElement = () =>
    within(view.body).getByRole('tabpanel')

  buildingList().scrollTop = 73
  await view.openBuilding('Château')

  expect(view.sheet.dataset.buildingView).toBe('detail')
  expect(view.sheet.dataset.buildingProject).toBe('true')
  expect(view.body.textContent).toContain('Croissance de base des créatures')
  expect(view.body.textContent).toContain('+100 %')

  const project: () => ButtonControl = () =>
    view.player.button('ObjectifChâteau')

  expect(project().getAttribute('aria-expanded')).toBe('true')

  await view.player.user.click(project())

  expect(project().getAttribute('aria-expanded')).toBe('false')

  await view.player.press('Aller à Fort ›')

  expect(view.title('Fort')).toBeTruthy()

  expect(project().getAttribute('aria-expanded')).toBe('false')

  await view.player.user.click(project())
  await view.openStep('Citadelle')

  expect(view.title('Citadelle')).toBeTruthy()
  expect(view.body.textContent).toContain('+50 %')

  expect(view.menu.back()).toBe(true)
  expect(view.title('Château')).toBeTruthy()

  await view.player.press('Retour')

  expect(view.sheet.dataset.buildingView).toBe('list')
  expect(buildingList().scrollTop).toBe(73)

  await view.openBuilding('Château')
  await view.openStep('Fort')

  expect(view.title('Fort')).toBeTruthy()

  view.menu.cancel()
  await view.menu.open()

  expect(view.title('Château')).toBeTruthy()

  view.menu.cancel(true)
  await view.menu.open()

  expect(view.sheet.dataset.buildingView).toBe('list')
})

it('builds a building, handles completion, timeout, built view and Grail install', async (): Promise<void> => {
  const limits = controlNetworkLimits()
  const state = sampleTownState()
  const view = await openTownMenu({ initialState: state })

  await view.menu.open()

  await view.openBuilding('Château')
  await view.player.press('Aller à Fort ›')

  const buildButton = view.player.button('Construire')

  await view.player.user.click(buildButton)

  expect(view.command).toHaveBeenCalledWith(8, 10)
  expect(view.player.button('Construction en cours…').disabled).toBe(true)

  await reachLimit(limits, 8000)
  await vi.advanceTimersByTimeAsync(0)

  expect(view.notify).toHaveBeenCalledWith('Construction non confirmée.')

  await view.player.press('Construire')

  const builtState = sampleTownState({
    buildings: state.buildings.map((item) =>
      item.id === 10 || item.id === 3 ? { ...item, built: true } : item,
    ),
  })

  view.setState(builtState)
  view.menu.update(builtState)

  expect(view.notify).toHaveBeenCalledWith('Bâtiment construit · Fort')
  expect(view.title('Château')).toBeTruthy()

  await view.player.press('Voir')

  expect(view.closeSheet).toHaveBeenCalledOnce()
  expect(view.command).toHaveBeenCalledWith(39, 3)

  view.menu.back()
  await view.player.press('Graal')
  await view.player.press('Installer le Graal')

  expect(view.command).toHaveBeenCalledWith(8, 8)
  expect(view.closeSheet).toHaveBeenCalledTimes(2)
})

it('renders unlock route in fort mode, variant descriptions, creature benefit and state reasons', async (): Promise<void> => {
  const fortState = sampleTownState({
    mode: 'fort',
    buildings: sampleTownState().buildings.map((item) =>
      item.id === 8 ? { ...item, allowed: false, state: 4 } : item,
    ),
  })
  const view = await openTownMenu({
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

  await view.player.press('Retour')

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

  const townView = await openTownMenu({
    initialState: sampleTownState({
      armyTownId: null,
      buildings: fortState.buildings,
    }),
  })

  await townView.menu.open()
  await townView.player.user.click(
    within(townView.body).getByRole('tab', { name: /^Construits/u }),
  )
  await townView.openBuilding('Mairie')

  expect(townView.body.textContent).toContain('Effets selon la variante')

  townView.menu.back()
  await townView.player.user.click(
    within(townView.body).getByRole('tab', { name: /^À construire/u }),
  )
  await townView.player.press('Graal')

  expect(townView.body.textContent).toContain('Graal')

  townView.menu.back()

  expect(townView.sheet.dataset.buildingView).toBe('list')

  const offTurn = sampleTownState({ turn: false })

  townView.setState(offTurn)
  townView.menu.update(offTurn)
  await townView.openBuilding('Guilde des mages 1')

  expect(townView.body.textContent).toContain('Disponible à ton tour')

  const build = townView.player.button('Construire')

  expect(build.disabled).toBe(true)

  await townView.player.user.click(build)
  await townView.player.user.click(
    required(townView.title('Guilde des mages 1'), 'mage guild heading'),
  )

  townView.setState(sampleTownState({ mode: 'map' }))
  await townView.player.user.click(
    required(townView.title('Guilde des mages 1'), 'mage guild heading'),
  )

  expect(townView.command).not.toHaveBeenCalled()
})

it('ignores a construction action left over after the engine changes screens', async (): Promise<void> => {
  const view = await openTownMenu()

  await view.menu.open()
  await view.openBuilding('Guilde des mages 1')

  const build = view.player.button('Construire')

  expect(build.disabled).toBe(false)

  view.setState(sampleTownState({ mode: 'map' }))
  await view.player.user.click(build)

  expect(view.command).not.toHaveBeenCalled()
  expect(view.closeSheet).not.toHaveBeenCalled()
})

it('replaces construction with the building visit action after engine confirmation', async (): Promise<void> => {
  const initialState = sampleTownState({
    buildings: sampleTownState().buildings.map((item) =>
      item.id === 1
        ? { ...item, name: 'Tour & <Étoile> "d’or" \'rare\'' }
        : item,
    ),
  })
  const view = await openTownMenu({ initialState })

  await view.menu.open()
  await view.openBuilding('Tour & <Étoile>')

  expect(view.title('Tour & <Étoile> "d’or" \'rare\'')).toBeTruthy()

  const build = view.player.button('Construire')

  await view.player.user.click(build)

  expect(view.command).toHaveBeenCalledExactlyOnceWith(8, 1)

  const completedState = {
    ...initialState,
    buildings: initialState.buildings.map((item) =>
      item.id === 1 ? { ...item, allowed: false, built: true, state: 2 } : item,
    ),
  }

  view.setState(completedState)
  view.menu.update(completedState)

  const visit = view.player.button('Voir')

  expect(visit.disabled).toBe(false)
  expect(view.notify).toHaveBeenCalledWith(
    'Bâtiment construit · Tour & <Étoile> "d’or" \'rare\'',
  )

  await view.player.user.click(visit)

  expect(view.closeSheet).toHaveBeenCalledOnce()
  expect(view.command).toHaveBeenLastCalledWith(39, 1)
})

it('clears a stale remembered project when reopening after external build', async (): Promise<void> => {
  const state = sampleTownState()
  const view = await openTownMenu({ initialState: state })

  await view.menu.open()
  await view.openBuilding('Château')
  await view.player.press('Aller à Fort ›')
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
