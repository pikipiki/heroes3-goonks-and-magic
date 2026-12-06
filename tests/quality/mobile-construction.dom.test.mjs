import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'
import { sampleTownState } from './town-building-menu-fixtures.mjs'

let env
let root

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv()
  await import('../../web/mobile.mjs')
  root = document.querySelector('#mobile-app')
  setElementSize(root, 390, 844)
  setElementSize(root.querySelector('#mobile-scene'), 390, 620, 48, 0)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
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
  await vi.advanceTimersByTimeAsync(1600)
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
  const toast = root.querySelector('.toast-mobile')
  sendState({ ...town, armyTownId: 20, buildings: [built] }, env)
  expect(toast.textContent).not.toContain('New building:')

  sendState({ ...town, buildings: [built] }, env)
  expect(toast.textContent).toBe('New building: Guilde des mages')
  expect(root.dataset.sheet).toBeUndefined()

  sendState({ ...town, armyTownId: 20, buildings: [built] }, env)
  await vi.advanceTimersByTimeAsync(1600)
  expect(root.dataset.sheet).toBe('build')
  root.querySelector('[data-ui="close-sheet"]').click()
})

it('leaves the construction list usable when the confirmation arrives after expiry', async () => {
  const town = await openConstruction(24)
  await vi.advanceTimersByTimeAsync(10001)
  const toast = root.querySelector('.toast-mobile')
  expect(toast.textContent).toBe('Construction non confirmée.')

  sendState({ ...town, buildings: [built] }, env)
  expect(toast.textContent).not.toContain('New building:')
  expect(root.dataset.sheet).toBe('build')
  expect(root.querySelector('[data-building-action]')?.textContent).not.toMatch(
    /^(Construire|Build)$/,
  )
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
      await vi.advanceTimersByTimeAsync(1600)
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
  await vi.advanceTimersByTimeAsync(1600)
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
  root.querySelector('[data-ui="close-sheet"]').click()
})

it.each([
  { language: 'fr', purchase: 'Recruter', maximum: 'Tout' },
  { language: 'en', purchase: 'Recruit', maximum: 'All' },
])(
  'keeps the typed quantity and waits for the full garrison receipt in $language',
  ({ language, purchase, maximum }) => {
    localeSession.language = language
    const slots = [
      { ...adibou, count: 2 },
      { ...royalAdibou, count: 6 },
      { ...adibou, count: 3 },
    ]
    const town = sampleTownState({ armies: [{ id: 5, slots }] })
    const shop = {
      ...town,
      mode: 'recruit',
      recruitUnit: adibou,
      recruitAmount: 1,
      recruitMaximum: 5,
    }
    const confirm = () => root.querySelector('[data-ui="confirm-recruit"]')
    const max = () => root.querySelector('[data-ui="max-recruit"]')
    const toast = () => root.querySelector('.toast-mobile')
    const command = env.runtime._vcmiMobileCommand
    const showTown = (snapshot) => {
      sendState(snapshot, env)
      vi.advanceTimersByTime(450)
      env.runFrame(500)
      env.runFrame(520)
      expect(root.dataset.mode).toBe('town')
    }

    showTown(town)
    sendState(
      { ...shop, turn: false, recruitAmount: 0, recruitMaximum: 0 },
      env,
    )
    expect(confirm().textContent).toBe(purchase)
    expect(confirm().disabled).toBe(true)
    expect(max().textContent).toBe(maximum)
    expect(max().disabled).toBe(true)
    const amount = root.querySelector('#recruit-number')
    expect(amount.disabled).toBe(true)

    sendState(shop, env)
    expect(amount.disabled).toBe(false)
    expect(amount.max).toBe('5')
    amount.focus()
    amount.value = '2.5'
    sendState({ ...shop, recruitAmount: 2 }, env)
    expect(amount.value).toBe('2.5')
    command.mockClear()
    confirm().click()
    expect(command).not.toHaveBeenCalled()
    amount.value = '0'
    confirm().click()
    expect(command).not.toHaveBeenCalled()
    amount.value = '2'
    confirm().click()
    expect(command.mock.calls).toEqual([
      [31, 2, 0, 0, 0, 0],
      [32, 0, 0, 0, 0, 0],
    ])

    const receipt = (total) => ({
      ...town,
      armies: [
        {
          id: 5,
          slots: [
            { ...adibou, count: total - 3 },
            { ...royalAdibou, count: 8 },
            slots[2],
          ],
        },
      ],
    })
    showTown(receipt(6))
    expect(toast().textContent).not.toContain('Recrutement confirmé')
    showTown(receipt(7))
    expect(toast().textContent).toContain('Recrutement confirmé : 2 Adibou')
    vi.advanceTimersByTime(3000)
    showTown(receipt(7))
    expect(toast().hidden).toBe(true)
  },
)
