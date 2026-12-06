import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment
let mobile

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'fr' })
  await import('../../web/mobile.mjs')
  mobile = document.querySelector('#mobile-app')
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const pikemen = { id: 1, name: 'Piquier', count: 8 }
const garrison = { id: 13, name: 'Garnison', slots: [pikemen] }
const hero = { id: 52, name: 'Catherine', slots: [pikemen] }

it.each([
  {
    mode: 'town',
    army: garrison,
    openArmy: () => mobile.querySelector('[data-ui=army]').click(),
    upgradeAction: '.sheet-body .army-upgrade-all',
  },
  {
    mode: 'hero',
    army: hero,
    openArmy: () => mobile.querySelector('[data-hero-tab=army]').click(),
    upgradeAction: '[data-hero-upgrade-all]',
  },
])(
  'requests the correct native upgrade quote from $mode',
  ({ mode, army, openArmy, upgradeAction }) => {
    const command = environment.runtime._vcmiMobileCommand
    const initial = {
      mode,
      turn: true,
      armies: [army],
      ...(mode === 'hero'
        ? { heroWindow: { id: hero.id, name: hero.name, owned: true } }
        : {}),
    }
    sendState({ mode: 'map', turn: true }, environment)
    sendState(initial, environment)
    openArmy()
    command.mockClear()
    const action = mobile.querySelector(upgradeAction)
    expect(action.disabled).toBe(false)
    action.focus()
    action.click()
    expect(command).toHaveBeenCalledExactlyOnceWith(121, army.id, 0, 0, 0, 0)

    const quote = mobile.querySelector('.army-upgrades-page')
    expect(quote.querySelector('[data-army-upgrade-confirm]').disabled).toBe(
      true,
    )
    sendState(
      {
        ...initial,
        armyUpgradeQuote: {
          armyId: army.id,
          status: 'unavailable',
          unavailableReason: 'noEvolution',
        },
      },
      environment,
    )
    expect(quote.querySelector('[role=status]').textContent).toContain(
      'Ces créatures n’ont plus d’évolution disponible.',
    )
    expect(quote.querySelector('[data-army-upgrade-confirm]')).toBeNull()
    quote.querySelector('[data-army-upgrade-cancel]').click()
    expect(quote.isConnected).toBe(false)
    expect(command).toHaveBeenCalledTimes(1)
  },
)
