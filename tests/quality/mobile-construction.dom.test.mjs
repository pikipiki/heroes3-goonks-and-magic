import { screen } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mjs'
import { sampleTownState } from './town-building-menu-fixtures.mjs'

let env
let root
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
  root = document.querySelector('#mobile-app')
  setElementSize(root, 390, 844)
  setElementSize(root.querySelector('#mobile-scene'), 390, 620, 48, 0)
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
const adibou = {
  id: 190,
  level: 7,
  rank: 0,
  name: 'Adibou',
  built: true,
  count: 2,
  cost: [0, 0, 0, 0, 0, 0, 3500],
}
const royalAdibou = { ...adibou, id: 191, rank: 1, name: 'Adibou royal' }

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
  root.querySelector('[data-building-id="1"]').click()
  env.runtime._vcmiMobileCommand.mockClear()
  root.querySelector('[data-building-action]').click()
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
  root.querySelector('[data-ui="close-sheet"]').click()
})

it('leaves the construction list usable when the confirmation arrives after expiry', async () => {
  const town = await openConstruction(24)
  await vi.advanceTimersByTimeAsync(10001)
  expect(screen.getByText('Construction non confirmée.')).toBeTruthy()

  sendState({ ...town, buildings: [built] }, env)
  expect(screen.queryByText(/^New building:/u)).toBeNull()
  expect(root.dataset.sheet).toBe('build')
  expect(root.querySelector('[data-building-action]')?.textContent).not.toMatch(
    /^(Construire|Build)$/,
  )
  root.querySelector('[data-ui="close-sheet"]').click()
})

it('clears a delayed construction highlight when leaving the town', async () => {
  const town = await openConstruction(31)
  root.querySelector('[data-ui="close-sheet"]').click()
  const result = { ...town, buildings: [built] }

  sendState(result, env)
  await reachArtworkLimit()
  expect(root.dataset.sheet).toBeUndefined()
  expect(root.querySelector('.toast-mobile').textContent).toBe(
    'New building: Guilde des mages',
  )

  const command = env.runtime._vcmiMobileCommand
  command.mockClear()
  const exitTown = root.querySelector('.mobile-nav [data-ui="back"]')
  exitTown.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(0, 0, 0, 0, 0, 0)
  sendState({ mode: 'map', turn: true }, env)
  sendState(result, env)
  await reachArtworkLimit()
  expect(root.dataset.sheet).toBe('build')
  root.querySelector('[data-ui="close-sheet"]').click()
})

it('clears the new building only when the player taps its position in the classic town', async () => {
  const scene = root.querySelector('#mobile-scene')
  setElementSize(root, 844, 390)
  setElementSize(scene, 800, 374, 48, 0)
  scene.setPointerCapture = vi.fn()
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
      for (const type of ['pointerdown', 'pointerup']) {
        const event = new MouseEvent(type, {
          bubbles: true,
          clientX: horizontal,
          clientY: vertical + 48,
        })
        Object.defineProperty(event, 'pointerId', { value: 1 })
        scene.dispatchEvent(event)
      }
      expect(pointer).toHaveBeenLastCalledWith(horizontal, vertical, 1)
      sendState(result, env)
      await reachArtworkLimit()
      expect(root.dataset.sheet).toBe(
        horizontal === 350 && vertical === 150 ? 'build' : undefined,
      )
    }
    expect(pointer).toHaveBeenCalledTimes(5)
    root.querySelector('[data-ui="close-sheet"]').click()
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
  const hall = sampleTownState({
    mode: 'fort',
    buildings: [royalNest],
    fortFamilies: [{ level: 7, count: 2, variants: [adibou, royal] }],
  })
  const command = env.runtime._vcmiMobileCommand
  sendState(hall, env)
  root.querySelector('[data-family-select="191"]').click()
  command.mockClear()
  const unlock = root.querySelector('[data-hall-build]')
  expect(unlock.hidden).toBe(false)
  unlock.click()
  await reachArtworkLimit()
  expect(root.dataset.sheet).toBe('build')
  expect(root.querySelector('.building-detail h3').textContent).toBe(
    royalNest.name,
  )
  expect(command.mock.calls.some(([code]) => code === 8)).toBe(false)
  root.querySelector('[data-ui="close-sheet"]').click()
  env.runFrame()
  const card = root.querySelector('[data-family-select="191"]')
  expect(root.dataset.sheet).toBeUndefined()
  expect(card.getAttribute('aria-pressed')).toBe('true')
  expect(document.activeElement).toBe(card)
})

it('recruits the highest built evolution once and reports the native stock change', async () => {
  const family = { level: 7, count: 2, variants: [adibou, royalAdibou] }
  const hall = sampleTownState({ mode: 'fort', fortFamilies: [family] })
  const command = env.runtime._vcmiMobileCommand

  sendState(hall, env)
  expect(
    root.querySelector('.creature-view-head [data-presentation-close]'),
  ).not.toBeNull()
  expect(root.querySelector('.hall-return-dock')).toBeNull()
  expect(
    root.querySelector('[data-recruit-all]').classList.contains('primary'),
  ).toBe(true)
  command.mockClear()
  root.querySelector('[data-recruit-all]').click()
  expect(root.dataset.sheet).toBe('recruit-all')
  expect(
    Array.from(
      root.querySelectorAll('.recruit-all-roster h3'),
      (heading) => heading.textContent,
    ),
  ).toEqual([royalAdibou.name])
  expect(command).not.toHaveBeenCalled()

  const confirm = root.querySelector('[data-ui="confirm-recruit-all"]')
  confirm.click()
  expect(confirm.disabled).toBe(true)
  confirm.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(53, 0, 0, 0, 0, 0)
  expect(root.dataset.sheet).toBe('recruit-all')

  sendState({ ...hall, fortFamilies: [{ ...family, count: 0 }] }, env)
  await vi.advanceTimersByTimeAsync(350)
  expect(root.dataset.sheet).toBe('recruitment-summary')
  expect(root.querySelector('.recruit-all-roster p').textContent).toMatch(
    /2 (recruited|recrutées) · 0 (available|disponibles)/,
  )
  expect(root.querySelector('[data-ui="confirm-recruit-all"]')).toBeNull()
  expect(command).toHaveBeenCalledTimes(1)
  const recruitmentReturn = root.querySelector(
    '.recruit-batch-actions [data-ui="close-sheet"]',
  )
  expect(recruitmentReturn.textContent).toMatch(/^(Back|Retour)$/)
  recruitmentReturn.click()
  expect(root.dataset.sheet).toBeUndefined()
})

it('closes the recruitment preview from its footer and keeps the existing stock', async () => {
  const family = { level: 7, count: 2, variants: [adibou, royalAdibou] }
  const hall = sampleTownState({ mode: 'fort', fortFamilies: [family] })
  const command = env.runtime._vcmiMobileCommand
  sendState(hall, env)
  const trigger = root.querySelector('[data-recruit-all]')
  trigger.focus()
  command.mockClear()
  trigger.click()

  const footer = root.querySelector('.recruit-batch-actions')
  const cancel = footer.querySelector('[data-ui="close-sheet"]')
  expect(cancel.textContent).toBe('Annuler')
  cancel.click()
  expect(footer.isConnected).toBe(false)
  expect(root.dataset.sheet).toBeUndefined()
  expect(document.activeElement).toBe(trigger)
  await vi.advanceTimersByTimeAsync(2_200)
  expect(command).not.toHaveBeenCalled()

  trigger.click()
  expect(root.dataset.sheet).toBe('recruit-all')
  expect(root.querySelector('.recruit-all-roster p').textContent).toBe(
    '2 disponibles',
  )
  root.querySelector('.sheet-head [data-ui="close-sheet"]').click()
  expect(command).not.toHaveBeenCalled()
  root.querySelector('.creature-view-head [data-presentation-close]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(43, 0, 0, 0, 0, 0)
})
