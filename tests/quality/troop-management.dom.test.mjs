import { it, expect, vi, afterEach } from 'vitest'

vi.hoisted(() => {
  if (
    typeof HTMLImageElement !== 'undefined' &&
    !HTMLImageElement.prototype.decode
  ) {
    HTMLImageElement.prototype.decode = () => Promise.resolve()
  }
})

import {
  troopActionCapabilities,
  createTroopActions,
} from '../../web/troop-actions.mjs'
import {
  armyUpgradeAffordable,
  armyUpgradeUnavailableMessage,
  createArmyUpgrades,
} from '../../web/army-upgrades.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const sampleHeroArmyState = {
  mode: 'hero',
  turn: true,
  armies: [
    {
      id: 10,
      name: 'Orrin',
      needsLastStack: true,
      slots: [
        { id: 1, name: 'Pikeman & <1>', count: 5 },
        { id: 2, name: 'Archer', count: 3 },
      ],
    },
  ],
  troopDeployment: {
    heroId: 10,
    troops: [{ slot: 0, maximum: 4 }],
    targets: [{ direction: 0, available: true }],
  },
}

it('evaluates troop action capabilities and handles leave, dismiss and timeout flows', () => {
  vi.useFakeTimers()
  const baseState = sampleHeroArmyState
  expect(troopActionCapabilities(baseState, 10, 0)).toMatchObject({
    dismiss: true,
    leave: true,
  })
  expect(
    troopActionCapabilities({ ...baseState, turn: false }, 10, 0),
  ).toMatchObject({ dismiss: false, leave: false })

  const root = document.createElement('div')
  const opener = document.createElement('button')
  document.body.append(root, opener)
  opener.focus()
  const commands = []
  const leftSlots = []
  const actions = createTroopActions({
    root,
    command: (...args) => commands.push(args),
    onLeave: (slot) => leftSlots.push(slot),
  })

  actions.update(baseState)
  actions.show(10, 9)
  actions.show(10, 0)
  const panel = root.querySelector('.troop-actions-page')
  expect(panel.hidden).toBe(false)

  panel.querySelector('[data-troop-action="leave"]').click()
  expect(leftSlots).toEqual([0])
  expect(panel.hidden).toBe(true)

  localeSession.language = 'fr'
  actions.show(10, 0)
  panel.querySelector('[data-troop-action="dismiss"]').click()
  panel.querySelector('[data-troop-action="back"]').click()
  panel.querySelector('[data-troop-action="dismiss"]').click()
  panel.querySelector('[data-troop-action="confirm"]').click()
  expect(commands).toEqual([[113, 10, 0, 1, 5]])

  vi.advanceTimersByTime(5000)
  expect(panel.querySelector('[role=status]').textContent).toContain(
    'Renvoi non confirmé',
  )
  panel.querySelector('[data-troop-action="back"]').click()
  panel.querySelector('[data-troop-action="back"]').click()
  expect(panel.hidden).toBe(true)

  localeSession.language = 'en'
  const makeLastStack = (count) => ({
    mode: 'town',
    turn: true,
    armies: [
      {
        id: 10,
        name: 'Orrin',
        needsLastStack: true,
        slots: [{ id: 1, name: 'Pikeman', count }],
      },
    ],
  })
  actions.update(makeLastStack(1))
  actions.show(10, 0)
  expect(panel.textContent).toContain('keep their last creature')
  expect(panel.textContent).toContain('Close the town')
  actions.update(makeLastStack(3))
  expect(panel.hidden).toBe(true)
  actions.show(10, 0)
  expect(panel.textContent).toContain('Split this stack first')
  actions.update({ ...makeLastStack(1), turn: false })
  expect(panel.hidden).toBe(true)
})

const readyUpgradeQuote = {
  armyId: 4,
  hash: 88,
  status: 'ready',
  units: [{ id: 2, fromName: 'Imp', name: 'Familiar', count: 10 }],
  cost: [0, 0, 0, 0, 0, 0, 500],
}

it('checks army upgrade affordability and unavailable messages', () => {
  expect(armyUpgradeAffordable(null)).toBe(false)
  expect(armyUpgradeAffordable({ units: [{ id: 1 }] })).toBe(true)
  expect(armyUpgradeAffordable({ units: [{ id: 1 }], cost: [0] }, [])).toBe(
    true,
  )
  expect(
    armyUpgradeAffordable(readyUpgradeQuote, [0, 0, 0, 0, 0, 0, 600]),
  ).toBe(true)
  expect(armyUpgradeAffordable({ units: [{ id: 1 }], cost: [10] }, [5])).toBe(
    false,
  )
  const reasons = [
    'noTown',
    'wrongTown',
    'requiredBuilding',
    'noEvolution',
    'other',
  ]
  for (const reason of reasons) {
    expect(
      armyUpgradeUnavailableMessage({ unavailableReason: reason }, 'fr'),
    ).toBeTruthy()
    expect(
      armyUpgradeUnavailableMessage({ unavailableReason: reason }, 'en'),
    ).toBeTruthy()
  }
})

it('handles army upgrade dialog lifecycle and timers', () => {
  vi.useFakeTimers()

  const root = document.createElement('div')
  const opener = document.createElement('button')
  document.body.append(root, opener)
  opener.focus()
  const commands = []
  const upgrades = createArmyUpgrades({
    root,
    command: (...args) => commands.push(args),
    portrait: (unit) => `<span data-p="${unit.id}"></span>`,
  })
  const panel = root.querySelector('.army-upgrades-page')

  upgrades.update({ turn: false })
  upgrades.show(4)
  expect(panel.hidden).toBe(true)

  localeSession.language = 'fr'
  upgrades.update({ turn: true, resources: [0, 0, 0, 0, 0, 0, 1000] })
  upgrades.show(4)
  upgrades.show(4)
  expect(commands).toEqual([[121, 4]])
  vi.advanceTimersByTime(5000)
  expect(panel.textContent).toContain('Devis non reçu')
  upgrades.close()
  upgrades.show(4)

  upgrades.update({
    turn: true,
    resources: [0, 0, 0, 0, 0, 0, 100],
    armyUpgradeQuote: readyUpgradeQuote,
  })
  vi.advanceTimersByTime(5000)
  expect(panel.textContent).toContain('Ressources insuffisantes')

  upgrades.update({
    turn: true,
    resources: [0, 0, 0, 0, 0, 0, 1000],
    armyUpgradeQuote: readyUpgradeQuote,
  })
  panel.querySelector('[data-army-upgrade-confirm]').click()
  expect(commands.at(-1)).toEqual([122, 4, 88])
  vi.advanceTimersByTime(5000)
  expect(panel.textContent).toContain('Amélioration non acceptée')

  panel.querySelector('[data-army-upgrade-confirm]').click()
  upgrades.update({
    turn: true,
    resources: [0, 0, 0, 0, 0, 0, 1000],
    armyUpgradeQuote: readyUpgradeQuote,
    armyUpgradeOperation: { armyId: 4, hash: 88, status: 'running' },
  })
  vi.advanceTimersByTime(5000)
  opener.remove()
  upgrades.update({
    turn: true,
    resources: [0, 0, 0, 0, 0, 0, 500],
    armyUpgradeOperation: { armyId: 4, hash: 88, status: 'done' },
  })
  expect(panel.hidden).toBe(true)
  const closedConfirm = panel.querySelector('[data-army-upgrade-confirm]')
  closedConfirm.disabled = false
  closedConfirm.click()
})

function makeUpgradeQuote(hash, overrides = {}) {
  return {
    armyId: 7,
    hash,
    status: 'ready',
    units: [{ id: 1, fromName: 'A', name: 'B', count: 1 }],
    cost: [0, 0, 0, 0, 0, 0, 10],
    ...overrides,
  }
}

it('handles army upgrade failures, stale quotes, unavailable status and error quotes', () => {
  localeSession.language = 'en'
  const root = document.createElement('div')
  document.body.append(root)
  const upgrades = createArmyUpgrades({ root, command: vi.fn() })
  const panel = root.querySelector('.army-upgrades-page')
  const richState = { turn: true, resources: [0, 0, 0, 0, 0, 0, 999] }

  upgrades.update(richState)
  upgrades.show(7)
  upgrades.update({
    ...richState,
    armyUpgradeQuote: makeUpgradeQuote(1, { error: true, units: [] }),
  })
  expect(panel.textContent).toContain('exceeds the game limit')

  upgrades.update({
    ...richState,
    armyUpgradeQuote: makeUpgradeQuote(1, {
      units: [],
      unavailableReason: 'noTown',
    }),
  })
  expect(panel.textContent).toContain('not in a town')
  expect(panel.querySelector('[data-army-upgrade-confirm]')).toBeNull()
  panel.querySelector('h2').click()
  const extraBtn = document.createElement('button')
  panel.append(extraBtn)
  extraBtn.click()

  upgrades.update({
    ...richState,
    armyUpgradeQuote: makeUpgradeQuote(2, {
      units: [{ id: 1, fromName: undefined, name: 'B & <1>', count: 1 }],
      cost: [],
    }),
  })
  panel.querySelector('[data-army-upgrade-confirm]').click()
  upgrades.update({
    ...richState,
    armyUpgradeQuote: makeUpgradeQuote(3, { status: 'stale', units: [] }),
  })
  expect(panel.textContent).toContain('army or cost changed')

  upgrades.update({ ...richState, armyUpgradeQuote: makeUpgradeQuote(4) })
  panel.querySelector('[data-army-upgrade-confirm]').click()
  upgrades.update({
    ...richState,
    armyUpgradeQuote: makeUpgradeQuote(4, { status: 'unavailable', units: [] }),
  })
  expect(panel.textContent).toContain('Upgrade unavailable')

  upgrades.update({ ...richState, armyUpgradeQuote: makeUpgradeQuote(5) })
  panel.querySelector('[data-army-upgrade-confirm]').click()
  upgrades.close()
  upgrades.update({
    ...richState,
    armyUpgradeOperation: { armyId: 7, hash: 5, status: 'failed' },
  })
  expect(panel.textContent).toContain('Upgrade interrupted')
  panel.querySelector('[data-army-upgrade-cancel]').click()
  expect(panel.hidden).toBe(true)

  upgrades.show(7)
  upgrades.update({ turn: false })
  expect(panel.hidden).toBe(true)
})

it('handles army upgrade icon preloading with failing or absent Image', async () => {
  vi.resetModules()
  vi.stubGlobal(
    'Image',
    class {
      decode() {
        return Promise.reject(new Error('decode'))
      }
    },
  )
  await import('../../web/army-upgrades.mjs')
  vi.resetModules()
  vi.stubGlobal('Image', undefined)
  await import('../../web/army-upgrades.mjs')
  vi.unstubAllGlobals()
})
