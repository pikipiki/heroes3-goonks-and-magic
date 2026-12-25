import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'
import {
  controlPointerCapture,
  gameNavigation,
  gameScene,
  gameShell,
  playerControls,
  statusMatching,
  touchGestures,
} from './mobile-user-fixtures.mjs'
import { controlNetworkLimits, reachLimit } from './network-limit-fixture.mjs'
import { creature, hallFrame } from './recruitment-fixtures.mts'
import { sampleTownState } from './town-building-menu-fixtures.mjs'

let env
let root
let scene
let player
let limits

async function reachArtworkLimit() {
  for (const limit of limits.splice(0)) limit.expire()

  await vi.advanceTimersByTimeAsync(1600)
}

beforeAll(async () => {
  vi.useFakeTimers()
  limits = controlNetworkLimits()
  env = installMobileEnv()
  await import('../../web/mobile.mjs')
  root = gameShell()
  scene = gameScene(root)
  player = playerControls(root)
  setElementSize(root, 390, 844)
  setElementSize(scene, 390, 620, 48, 0)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  env.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const building = {
  id: 1,
  key: 'core:mageGuild1',
  name: 'Guilde des mages',
  allowed: true,
  built: false,
  state: 0,
  cost: [0, 0, 0, 0, 0, 0, 2000],
}
const built = { ...building, allowed: false, built: true, state: 2 }
const adibou = creature({
  id: 190,
  level: 7,
  rank: 0,
  name: 'Adibou',
  built: true,
  count: 2,
  cost: [0, 0, 0, 0, 0, 0, 3500],
})
const royalAdibou = { ...adibou, id: 191, rank: 1, name: 'Adibou royal' }

const sheet = () => screen.queryByRole('dialog')

const inSheet = (name) => within(sheet()).queryByRole('button', { name })

const closeSheet = () => player.pressKey(inSheet(/^(?:Fermer|Close)/u))

const royalCard = () => player.button(/^Adibou royal.*(?:Verrouillé|Locked)$/u)

const recruitAll = () => player.button(/^(?:Tout recruter|Recruit all)/u)

const confirmAll = /^(?:Tout recruter|Recruit all)/u

const command = () => env.runtime._vcmiMobileCommand

async function openConstruction(townId, overrides = {}) {
  const town = sampleTownState({
    armyTownId: townId,
    openTownHall: true,
    buildings: [building],
    ...overrides,
  })

  sendState(town, env)
  await reachArtworkLimit()

  expect(root.dataset.sheet).toBe('build')

  await player.user.click(inSheet(/^Guilde des mages/u))
  command().mockClear()
  await player.user.click(inSheet(/^(?:Construire|Build)$/u))

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledExactlyOnceWith(
    8,
    1,
    0,
    0,
    0,
    0,
  )

  return town
}

it('emphasizes a newly confirmed building only in the town that sent the command', async () => {
  const town = await openConstruction(19)

  sendState({ ...town, armyTownId: 20, buildings: [built] }, env)

  expect(screen.queryByText(/^New building:/u)).toBeNull()

  sendState({ ...town, buildings: [built] }, env)

  expect(screen.getByText('New building: Guilde des mages')).toBeTruthy()
  expect(root.dataset.sheet).toBeUndefined()

  sendState({ ...town, armyTownId: 20, buildings: [built] }, env)
  await reachArtworkLimit()

  expect(root.dataset.sheet).toBe('build')

  await closeSheet()
})

it('leaves the construction list usable when the confirmation arrives after expiry', async () => {
  const town = await openConstruction(24)

  await vi.advanceTimersByTimeAsync(10001)
  await reachLimit(limits, 8000)
  await vi.advanceTimersByTimeAsync(0)

  expect(screen.getByText('Construction non confirmée.')).toBeTruthy()

  sendState({ ...town, buildings: [built] }, env)

  expect(screen.queryByText(/^New building:/u)).toBeNull()
  expect(root.dataset.sheet).toBe('build')
  expect(inSheet(/^(?:Construire|Build)$/u)).toBeNull()

  await closeSheet()
})

it('clears a delayed construction highlight when leaving the town', async () => {
  const town = await openConstruction(31)

  await closeSheet()

  const result = { ...town, buildings: [built] }

  sendState(result, env)
  await reachArtworkLimit()

  expect(root.dataset.sheet).toBeUndefined()
  expect(statusMatching(root, /./u).textContent).toBe(
    'New building: Guilde des mages',
  )

  command().mockClear()
  await player.user.click(
    within(gameNavigation(root)).getByRole('button', {
      name: /^(?:Back|Retour)$/u,
    }),
  )

  expect(command()).toHaveBeenCalledExactlyOnceWith(0, 0, 0, 0, 0, 0)

  sendState({ mode: 'map', turn: true }, env)
  sendState(result, env)
  await reachArtworkLimit()

  expect(root.dataset.sheet).toBe('build')

  await closeSheet()
})

it('clears the new building only when the player taps its position in the classic town', async () => {
  setElementSize(root, 844, 390)
  setElementSize(scene, 800, 374, 48, 0)
  controlPointerCapture(scene, true)

  const gestures = touchGestures(player.user, scene)

  try {
    const town = await openConstruction(25, { townFaction: undefined })
    const result = {
      ...town,
      buildings: [{ ...built, rect: { x: 320, y: 120, w: 60, h: 60 } }],
    }

    sendState(result, env)
    await vi.advanceTimersByTimeAsync(450)
    env.runFrame(500)

    const pointer = env.runtime._vcmiMobilePointer

    pointer.mockClear()

    for (const [horizontal, vertical] of [
      [300, 150],
      [400, 150],
      [350, 100],
      [350, 200],
      [350, 150],
    ]) {
      await gestures.press(horizontal, vertical + 48)
      await gestures.release(horizontal, vertical + 48)

      expect(pointer).toHaveBeenLastCalledWith(horizontal, vertical, 1)

      sendState(result, env)
      await reachArtworkLimit()

      expect(root.dataset.sheet).toBe(
        horizontal === 350 && vertical === 150 ? 'build' : undefined,
      )
    }

    expect(pointer).toHaveBeenCalledTimes(5)

    await closeSheet()
  } finally {
    setElementSize(root, 390, 844)
    setElementSize(scene, 390, 620, 48, 0)
  }
})

it('routes locked Royal Adibou to its dwelling and returns to the selected card', async () => {
  const royalNest = {
    ...building,
    id: 151,
    key: 'goonk:dwellingUpLvl8',
    name: 'Nid royal d’Adibou',
    cost: [0, 15, 0, 15, 15, 15, 15000],
  }
  const royal = {
    ...royalAdibou,
    built: false,
    requiredBuildingId: royalNest.id,
  }
  const hall = hallFrame({
    buildings: [royalNest],
    fortFamilies: [{ level: 7, count: 2, variants: [adibou, royal] }],
  })

  sendState(hall, env)
  await player.user.click(royalCard())
  command().mockClear()
  await player.press(/^(?:How to unlock|Comment débloquer)/u)
  await reachArtworkLimit()

  expect(root.dataset.sheet).toBe('build')
  expect(
    within(sheet()).getByRole('heading', { level: 3, name: royalNest.name }),
  ).toBeTruthy()
  expect(command().mock.calls.some(([code]) => code === 8)).toBe(false)

  await closeSheet()
  env.runFrame()

  const card = royalCard()

  expect(root.dataset.sheet).toBeUndefined()
  expect(card.getAttribute('aria-description')).toMatch(
    /^Adibou royal, form(?:e)? II, (?:verrouillée|locked)$/u,
  )
  expect(card.getAttribute('aria-pressed')).toBe('true')
  expect(document.activeElement).toBe(card)
})

it('recruits the highest built evolution once and reports the native stock change', async () => {
  const family = { level: 7, count: 2, variants: [adibou, royalAdibou] }
  const hall = hallFrame({ fortFamilies: [family] })

  sendState(hall, env)

  expect(player.button(/^(?:Fermer|Close)/u)).toBeTruthy()
  expect(player.findButton(/^(?:Back|Retour)/u)).toBeNull()
  expect(recruitAll().classList.contains('primary')).toBe(true)

  command().mockClear()
  await player.user.click(recruitAll())

  expect(root.dataset.sheet).toBe('recruit-all')
  expect(
    within(sheet())
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent),
  ).toEqual([royalAdibou.name])
  expect(command()).not.toHaveBeenCalled()

  const confirm = inSheet(confirmAll)

  await player.user.click(confirm)

  expect(confirm.disabled).toBe(true)

  await player.user.click(confirm)

  expect(command()).toHaveBeenCalledExactlyOnceWith(53, 0, 0, 0, 0, 0)
  expect(root.dataset.sheet).toBe('recruit-all')

  sendState({ ...hall, fortFamilies: [{ ...family, count: 0 }] }, env)
  await reachLimit(limits, 350)

  expect(root.dataset.sheet).toBe('recruitment-summary')
  expect(
    within(sheet()).getByText(
      /2 (recruited|recrutées) · 0 (available|disponibles)/u,
    ),
  ).toBeTruthy()
  expect(inSheet(confirmAll)).toBeNull()
  expect(command()).toHaveBeenCalledTimes(1)

  const [footerReturn] = within(sheet()).getAllByRole('button', {
    name: /^(?:Back|Retour)$/u,
  })

  await player.pressKey(footerReturn)

  expect(root.dataset.sheet).toBeUndefined()
})

it('closes the recruitment preview from its footer and keeps the existing stock', async () => {
  const unknown = { ...royalAdibou, key: 'other-mod:unknown' }
  const family = { level: 7, count: 2, variants: [adibou, unknown] }
  const hall = hallFrame({ fortFamilies: [family] })

  sendState(hall, env)

  const trigger = recruitAll()

  command().mockClear()
  await player.pressKey(trigger)

  const cancel = inSheet('Annuler')

  await player.pressKey(cancel)

  expect(cancel.isConnected).toBe(false)
  expect(root.dataset.sheet).toBeUndefined()
  expect(document.activeElement).toBe(trigger)

  await vi.advanceTimersByTimeAsync(2_200)

  expect(command()).not.toHaveBeenCalled()

  await player.user.click(trigger)

  expect(root.dataset.sheet).toBe('recruit-all')
  expect(within(sheet()).getByText('2 disponibles')).toBeTruthy()

  await closeSheet()

  expect(command()).not.toHaveBeenCalled()

  await player.press(/^(?:Fermer|Close)/u)

  expect(command()).toHaveBeenCalledExactlyOnceWith(43, 0, 0, 0, 0, 0)
})
