import { screen, within } from 'storybook/test'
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
import { playerControls } from './mobile-user-fixtures.mjs'
import { controlNetworkLimits, passLimits } from './network-limit-fixture.mjs'

const player = playerControls(document.body)

const quotePage = () => screen.queryByRole('dialog')

const confirmName = /^(?:Confirm upgrades|Confirmer les améliorations)$/u

const confirmButton = () => player.findButton(confirmName)

const confirmUpgrades = () => player.press(confirmName)

const defaultLanguage = localeSession.language

afterEach(() => {
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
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

  expect(armyUpgradeUnavailableMessage(null, 'en')).toBeTruthy()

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

it('handles army upgrade dialog lifecycle and timers', async () => {
  const limits = controlNetworkLimits()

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
          const confirm = confirmButton()

          expect(confirm.disabled).toBe(true)

          upgrades.update(receipt)

          expect(confirmButton()).toBe(confirm)
        }
      }
    },
    portraitSource: (unit) => `/portraits/${unit.id}.png`,
  })
  let acknowledgeUpgrade = false

  upgrades.update({ turn: false })
  upgrades.show(4)

  expect(quotePage()).toBeNull()

  localeSession.language = 'fr'
  upgrades.update({ turn: true, resources: [0, 0, 0, 0, 0, 0, 1000] })
  upgrades.show(4)
  upgrades.show(4)

  const firstPanel = quotePage()

  expect(commands).toEqual([[121, 4]])

  await passLimits(limits)

  expect(firstPanel.textContent).toContain('Devis non reçu')

  upgrades.close()

  expect(quotePage()).toBeNull()
  expect(document.activeElement).toBe(opener)

  opener.blur()
  upgrades.close()

  expect(document.activeElement).not.toBe(opener)

  opener.focus()
  upgrades.show(4)

  const panel = quotePage()

  expect(screen.getAllByRole('dialog')).toHaveLength(1)

  upgrades.update({
    turn: true,
    resources: [0, 0, 0, 0, 0, 0, 100],
    armyUpgradeQuote: readyUpgradeQuote,
  })
  await passLimits(limits)

  expect(panel.textContent).toContain('Ressources insuffisantes')
  expect(within(panel).getByAltText('Familiar').getAttribute('src')).toBe(
    '/portraits/2.png',
  )

  upgrades.update({
    turn: true,
    resources: [0, 0, 0, 0, 0, 0, 1000],
    armyUpgradeQuote: readyUpgradeQuote,
  })
  await confirmUpgrades()

  expect(commands.at(-1)).toEqual([122, 4, 88])

  await passLimits(limits)

  expect(panel.textContent).toContain('Amélioration non acceptée')

  opener.remove()
  acknowledgeUpgrade = true
  await confirmUpgrades()

  expect(panel.isConnected).toBe(false)

  await passLimits(limits)

  expect(quotePage()).toBeNull()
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

it('gives a new upgrade its own acknowledgement deadline after a synchronous receipt', async () => {
  const limits = controlNetworkLimits()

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

    return confirmUpgrades()
  }

  await showQuote(41)

  expect(quotePage()).toBeNull()

  const earlier = limits.length

  await showQuote(42)

  const panel = quotePage()

  expect(command).toHaveBeenLastCalledWith(122, 7, 42)
  expect(confirmButton().disabled).toBe(true)

  await passLimits(limits.slice(0, earlier + 1))

  expect(panel.textContent).toContain('Upgrading…')
  expect(confirmButton().disabled).toBe(true)

  await passLimits(limits)

  expect(panel.textContent).toContain('Upgrade not accepted.')
  expect(confirmButton().disabled).toBe(false)

  upgrades.close()
})

it('gives a reopened quote its own deadline after a synchronous turn change', async () => {
  const limits = controlNetworkLimits()

  localeSession.language = 'en'

  const root = document.createElement('div')

  document.body.append(root)

  const changeTurn = vi.fn(() => upgrades.update({ turn: false }))
  const upgrades = createArmyUpgrades({ root, command: changeTurn })

  upgrades.update({ turn: true })
  upgrades.show(7)

  expect(quotePage()).toBeNull()
  expect(changeTurn).toHaveBeenLastCalledWith(121, 7)

  changeTurn.mockImplementation(() => {})
  upgrades.update({ turn: true })
  upgrades.show(8)

  const panel = quotePage()

  expect(changeTurn).toHaveBeenLastCalledWith(121, 8)

  await passLimits(limits.slice(0, 1))

  expect(panel.textContent).toContain('Calculating the maximum')

  await passLimits(limits)

  expect(panel.textContent).toContain('No quote received.')

  upgrades.close()
})

it('handles army upgrade failures, stale quotes, unavailable status and error quotes', async () => {
  const limits = controlNetworkLimits()

  localeSession.language = 'en'

  const root = document.createElement('div')

  document.body.append(root)

  const upgrades = createArmyUpgrades({ root, command: vi.fn() })
  const richState = { turn: true, resources: [0, 0, 0, 0, 0, 0, 999] }

  upgrades.update(richState)
  upgrades.show(7)

  const panel = quotePage()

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
  expect(confirmButton()).toBeNull()

  await player.user.click(within(panel).getByRole('heading', { level: 2 }))

  expect(quotePage()).toBe(panel)

  upgrades.update({
    ...richState,
    armyUpgradeQuote: makeUpgradeQuote(2, {
      units: [{ id: 1, fromName: undefined, name: 'B & <1>', count: 1 }],
      cost: [],
    }),
  })
  await confirmUpgrades()
  upgrades.update({
    ...richState,
    armyUpgradeQuote: makeUpgradeQuote(3, { status: 'stale', units: [] }),
  })

  expect(panel.textContent).toContain('army or cost changed')

  await passLimits(limits)

  expect(panel.textContent).toContain('army or cost changed')

  upgrades.update({ ...richState, armyUpgradeQuote: makeUpgradeQuote(4) })
  await confirmUpgrades()
  upgrades.update({
    ...richState,
    armyUpgradeQuote: makeUpgradeQuote(4, { status: 'unavailable', units: [] }),
  })

  expect(panel.textContent).toContain('Upgrade unavailable')

  upgrades.update({ ...richState, armyUpgradeQuote: makeUpgradeQuote(5) })
  await confirmUpgrades()
  upgrades.update({
    ...richState,
    armyUpgradeOperation: { armyId: 7, hash: 5, status: 'running' },
  })
  await passLimits(limits)

  expect(panel.textContent).toContain('Upgrading…')

  upgrades.close()
  upgrades.update({
    ...richState,
    armyUpgradeOperation: { armyId: 7, hash: 5, status: 'failed' },
  })

  expect(panel.textContent).toContain('Upgrade interrupted')

  await player.press('Cancel')

  expect(panel.isConnected).toBe(false)

  upgrades.show(7)
  upgrades.update({ turn: false })

  expect(quotePage()).toBeNull()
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
