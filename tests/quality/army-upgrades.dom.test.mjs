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
    command: (...args) => {
      commands.push(args)
      if (args[0] !== 122 || !acknowledgeUpgrade) return
      for (const status of ['running', 'done']) {
        const receipt = {
          turn: true,
          resources: [0, 0, 0, 0, 0, 0, 500],
          armyUpgradeOperation: { armyId: 4, hash: 88, status },
        }
        upgrades.update(receipt)
        if (status === 'running') {
          const confirm = root.querySelector('[data-army-upgrade-confirm]')
          expect(confirm.disabled).toBe(true)
          upgrades.update(receipt)
          expect(root.querySelector('[data-army-upgrade-confirm]')).toBe(
            confirm,
          )
        }
      }
    },
    portrait: (unit) => `<span data-p="${unit.id}"></span>`,
  })
  let acknowledgeUpgrade = false
  upgrades.update({ turn: false })
  upgrades.show(4)
  expect(root.querySelector('.army-upgrades-page')).toBeNull()

  localeSession.language = 'fr'
  upgrades.update({ turn: true, resources: [0, 0, 0, 0, 0, 0, 1000] })
  upgrades.show(4)
  upgrades.show(4)
  const firstPanel = root.querySelector('.army-upgrades-page')
  expect(commands).toEqual([[121, 4]])
  vi.advanceTimersByTime(5000)
  expect(firstPanel.textContent).toContain('Devis non reçu')
  upgrades.close()
  expect(root.querySelector('.army-upgrades-page')).toBeNull()
  expect(document.activeElement).toBe(opener)
  opener.blur()
  upgrades.close()
  expect(document.activeElement).not.toBe(opener)
  opener.focus()
  upgrades.show(4)
  const panel = root.querySelector('.army-upgrades-page')
  expect(root.querySelectorAll('.army-upgrades-page')).toHaveLength(1)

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

  opener.remove()
  acknowledgeUpgrade = true
  panel.querySelector('[data-army-upgrade-confirm]').click()
  expect(panel.isConnected).toBe(false)
  vi.advanceTimersByTime(5000)
  expect(root.querySelector('.army-upgrades-page')).toBeNull()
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

it('gives a new upgrade its own acknowledgement deadline after a synchronous receipt', () => {
  vi.useFakeTimers()
  localeSession.language = 'en'
  const root = document.createElement('div')
  document.body.append(root)
  const state = { turn: true, resources: [0, 0, 0, 0, 0, 0, 500] }
  const command = vi.fn((action, armyId, hash) => {
    if (action !== 122 || hash !== 41) return
    for (const status of ['running', 'done']) {
      upgrades.update({
        ...state,
        armyUpgradeOperation: { armyId, hash, status },
      })
    }
  })
  const upgrades = createArmyUpgrades({ root, command })
  const showQuote = (hash) => {
    upgrades.update(state)
    upgrades.show(7)
    upgrades.update({ ...state, armyUpgradeQuote: makeUpgradeQuote(hash) })
    const confirm = root.querySelector('[data-army-upgrade-confirm]')
    confirm.click()
  }

  showQuote(41)
  expect(root.querySelector('.army-upgrades-page')).toBeNull()
  vi.advanceTimersByTime(1000)
  showQuote(42)
  const panel = root.querySelector('.army-upgrades-page')
  expect(command).toHaveBeenLastCalledWith(122, 7, 42)
  expect(panel.querySelector('[data-army-upgrade-confirm]').disabled).toBe(true)
  vi.advanceTimersByTime(4000)
  expect(panel.textContent).toContain('Upgrading…')
  expect(panel.querySelector('[data-army-upgrade-confirm]').disabled).toBe(true)
  vi.advanceTimersByTime(1000)
  expect(panel.textContent).toContain('Upgrade not accepted.')
  expect(panel.querySelector('[data-army-upgrade-confirm]').disabled).toBe(
    false,
  )
  upgrades.close()
})

it('gives a reopened quote its own deadline after a synchronous turn change', () => {
  vi.useFakeTimers()
  localeSession.language = 'en'
  const root = document.createElement('div')
  document.body.append(root)
  const changeTurn = vi.fn(() => upgrades.update({ turn: false }))
  const upgrades = createArmyUpgrades({ root, command: changeTurn })
  upgrades.update({ turn: true })
  upgrades.show(7)
  expect(root.querySelector('.army-upgrades-page')).toBeNull()
  expect(changeTurn).toHaveBeenLastCalledWith(121, 7)

  vi.advanceTimersByTime(1000)
  changeTurn.mockImplementation(() => {})
  upgrades.update({ turn: true })
  upgrades.show(8)
  const panel = root.querySelector('.army-upgrades-page')
  expect(changeTurn).toHaveBeenLastCalledWith(121, 8)
  vi.advanceTimersByTime(4000)
  expect(panel.textContent).toContain('Calculating the maximum')
  vi.advanceTimersByTime(1000)
  expect(panel.textContent).toContain('No quote received.')
  upgrades.close()
})

it('handles army upgrade failures, stale quotes, unavailable status and error quotes', () => {
  vi.useFakeTimers()
  localeSession.language = 'en'
  const root = document.createElement('div')
  document.body.append(root)
  const upgrades = createArmyUpgrades({ root, command: vi.fn() })
  const richState = { turn: true, resources: [0, 0, 0, 0, 0, 0, 999] }

  upgrades.update(richState)
  upgrades.show(7)
  const panel = root.querySelector('.army-upgrades-page')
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
  vi.advanceTimersByTime(5000)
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
  upgrades.update({
    ...richState,
    armyUpgradeOperation: { armyId: 7, hash: 5, status: 'running' },
  })
  vi.advanceTimersByTime(5000)
  expect(panel.textContent).toContain('Upgrading…')
  upgrades.close()
  upgrades.update({
    ...richState,
    armyUpgradeOperation: { armyId: 7, hash: 5, status: 'failed' },
  })
  expect(panel.textContent).toContain('Upgrade interrupted')
  panel.querySelector('[data-army-upgrade-cancel]').click()
  expect(panel.isConnected).toBe(false)

  upgrades.show(7)
  upgrades.update({ turn: false })
  expect(root.querySelector('.army-upgrades-page')).toBeNull()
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
