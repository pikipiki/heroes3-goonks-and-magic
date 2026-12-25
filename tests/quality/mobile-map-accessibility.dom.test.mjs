import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { screen, within } from 'storybook/test'
import {
  battleLossEstimates,
  setBattleLossEstimates,
} from '../../web/battle-preferences.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
  setElementSize,
  setOverviewSize,
} from './mobile-fixtures.mjs'
import {
  gameNavigation,
  gameScene,
  gameShell,
  playerControls,
  topBar,
  touchGestures,
} from './mobile-user-fixtures.mjs'

let env
let root
let scene
let navigation
let player

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv({ language: 'fr' })
  await import('../../web/mobile.mjs')
  root = gameShell()
  scene = gameScene(root)
  navigation = gameNavigation(root)
  player = playerControls(root)
  setElementSize(root, 390, 844)
  setElementSize(topBar(root), 390, 48)
  setElementSize(navigation, 390, 56, 788, 0)
  setElementSize(scene, 390, 620, 48, 0)
  setOverviewSize(240, 240, 48, 0)
  vi.advanceTimersByTime(500)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  env.restore()
  document.body.replaceChildren()
})

const overview = () =>
  screen.queryByLabelText(/^(?:Vue d’ensemble|(?:Map|Town) overview)/u)

it('labels the English aerial view and restores hero centering after its receipt', async () => {
  const command = env.runtime._vcmiMobileCommand
  const previousLanguage = localeSession.language

  try {
    localeSession.language = 'en'
    sendState({ ...sampleMapState, worldView: true }, env)

    const center = screen.getByRole('button', {
      name: 'Exit aerial view and return to hero',
    })

    expect(center.textContent).toBe('🗺️ Normal view')

    command.mockClear()
    await player.user.click(center)

    expect(command).toHaveBeenCalledExactlyOnceWith(87, 0, 0, 0, 0, 0)

    sendState({ ...sampleMapState, worldView: false }, env)

    expect(center.textContent).toBe('◎ Hero')
    expect(center.getAttribute('aria-label')).toBe('Center on hero')
  } finally {
    localeSession.language = previousLanguage
  }
})

it('leaves overview keys alone until the map has a drawable region', async () => {
  const pointer = env.runtime._vcmiMobilePointer
  const pageKeys = vi.fn()

  const pressOverviewKey = async (key) => {
    overview().focus()
    window.addEventListener('keydown', pageKeys, { capture: true })
    await player.user.keyboard(`{${key}}`)
    window.removeEventListener('keydown', pageKeys, { capture: true })

    const [event] = pageKeys.mock.lastCall

    return event.defaultPrevented
  }

  sendState({ mode: 'menu' }, env)
  pointer.mockClear()

  expect(overview()).toBeNull()

  sendState(sampleMapState, env)
  env.runFrame(2300)
  pointer.mockClear()
  overview().focus()
  setElementSize(scene, 844, 342, 48, 0)
  vi.advanceTimersByTime(450)
  sendState({ ...sampleMapState, mode: 'town' }, env)

  expect(root.dataset.mode).toBe('town')
  expect(await pressOverviewKey('ArrowRight')).toBe(false)
  expect(pointer).not.toHaveBeenCalled()

  setElementSize(scene, 390, 620, 48, 0)
  sendState(sampleMapState, env)
  env.runFrame(2350)
  pointer.mockClear()
  sendState({ ...sampleMapState, mapOverview: undefined })

  expect(await pressOverviewKey('Tab')).toBe(false)
  expect(await pressOverviewKey('ArrowRight')).toBe(true)
  expect(pointer).not.toHaveBeenCalled()

  env.runFrame(2400)

  expect(overview()).toBeNull()

  sendState(sampleMapState, env)
  env.runFrame(2500)

  expect(await pressOverviewKey('ArrowRight')).toBe(true)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    expect.any(Number),
    expect.any(Number),
    5,
  )
})

it('ignores a tap in the minimap border and centers the playable region', async () => {
  const pointer = env.runtime._vcmiMobilePointer
  const mapOverview = {
    ...sampleMapState.mapOverview,
    rect: { ...sampleMapState.mapOverview.rect, h: 96 },
  }

  sendState({ ...sampleMapState, mapOverview }, env)
  pointer.mockClear()

  const finger = touchGestures(player.user, overview())

  await finger.press(120, 54)

  expect(pointer).not.toHaveBeenCalled()

  await finger.release(120, 54)
  await finger.press(120, 168)

  expect(pointer).toHaveBeenCalledExactlyOnceWith(682, 74, 5)

  await finger.release(120, 168)
})

it('keeps the map canvas and hero focus when changing battle loss estimates', () => {
  sendState(sampleMapState, env)

  const command = env.runtime._vcmiMobileCommand
  const center = player.button('Recentrer sur le héros')
  const preference = battleLossEstimates()

  center.focus()
  command.mockClear()

  try {
    setBattleLossEstimates(!preference)

    expect(battleLossEstimates()).toBe(!preference)
    expect(gameScene(root)).toBe(scene)
    expect(scene.getAttribute('aria-label')).toBe('Scène de jeu tactile')
    expect(document.activeElement).toBe(center)
    expect(command).not.toHaveBeenCalled()
  } finally {
    setBattleLossEstimates(preference)
  }
})

it('explains an empty town list before opening the first town on the map', async () => {
  const command = env.runtime._vcmiMobileCommand

  const openTowns = () => player.choose(navigation, 'Villes')

  const sheet = () => screen.queryByRole('dialog')

  const map = { ...sampleMapState, towns: undefined }

  sendState(map, env)
  command.mockClear()
  await openTowns()

  expect(root.dataset.sheet).toBe('towns')
  expect(within(sheet()).getByText('Aucun élément disponible.')).toBeTruthy()
  expect(command).not.toHaveBeenCalled()

  await player.press('Fermer')

  expect(sheet()).toBeNull()

  const [town] = sampleMapState.towns

  sendState({ ...map, towns: [town] }, env)
  await openTowns()

  expect(command).toHaveBeenCalledExactlyOnceWith(5, town.index, 0, 0, 0, 0)
  expect(root.dataset.sheet).toBeUndefined()
})
