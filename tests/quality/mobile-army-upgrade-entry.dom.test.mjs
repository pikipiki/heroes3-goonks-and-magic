import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { sendState } from './mobile-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

let environment
let player
let navigation
let navigationArea

beforeAll(async () => {
  const game = await openGame()

  environment = game.env
  player = game.player
  navigationArea = game.navigation
  navigation = playerControls(navigationArea)
})

afterAll(() => closeGame(environment))

const confirmName = 'Confirmer les améliorations'
const upgradeAll = /Tout améliorer$/u

const findQuote = () => screen.queryByRole('dialog', { name: 'Tout améliorer' })

const quoteControls = () => playerControls(findQuote())

const openTownArmy = () =>
  navigation.choose(navigationArea, /(?:Armée|Garnison)/u)

const pikemen = { id: 1, name: 'Piquier', count: 8 }
const garrison = { id: 13, name: 'Garnison', slots: [pikemen] }
const hero = { id: 52, name: 'Catherine', slots: [pikemen] }

it.each([
  {
    mode: 'town',
    army: garrison,
    openArmy: () => openTownArmy(),
  },
  {
    mode: 'hero',
    army: hero,
    openArmy: () => player.user.click(player.button(/^Armée/u)),
  },
])(
  'requests the correct native upgrade quote from $mode',
  async ({ mode, army, openArmy }) => {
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
    await openArmy()
    command.mockClear()

    const action = player.button(upgradeAll)

    expect(action.disabled).toBe(false)

    await player.user.click(action)

    expect(command).toHaveBeenCalledExactlyOnceWith(121, army.id, 0, 0, 0, 0)

    const quote = quoteControls()

    expect(quote.button(confirmName).disabled).toBe(true)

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

    expect(within(findQuote()).getByRole('status').textContent).toContain(
      'Ces créatures n’ont plus d’évolution disponible.',
    )
    expect(quote.findButton(confirmName)).toBeNull()

    await quote.press('Fermer')

    expect(findQuote()).toBeNull()
    expect(command).toHaveBeenCalledTimes(1)
  },
)

it('shows the quoted evolution and closes the quote when the player loses their turn', async () => {
  const command = environment.runtime._vcmiMobileCommand
  const initial = {
    mode: 'town',
    turn: true,
    armies: [garrison],
    resources: [0, 0, 0, 0, 0, 0, 2_000],
  }

  sendState({ mode: 'map', turn: true }, environment)
  sendState(initial, environment)
  await openTownArmy()
  command.mockClear()
  await player.press(upgradeAll)

  const halberdier = {
    id: 1,
    fromName: 'Piquier',
    name: 'Hallebardier',
    count: pikemen.count,
  }
  const armyUpgradeQuote = {
    armyId: garrison.id,
    hash: 51,
    status: 'ready',
    units: [halberdier],
    cost: [0, 0, 0, 0, 0, 0, 400],
  }
  const quote = quoteControls()

  const evolution = () => within(findQuote()).queryByRole('article')

  sendState(
    { ...initial, armyUpgradeQuote: { ...armyUpgradeQuote, armyId: hero.id } },
    environment,
  )

  expect(evolution()).toBeNull()
  expect(quote.button(confirmName).disabled).toBe(true)

  sendState({ ...initial, armyUpgradeQuote }, environment)

  expect(evolution().textContent).toContain('Piquier × 8')
  expect(evolution().textContent).toContain('Hallebardier × 8')
  expect(
    within(evolution()).getByRole('img', { name: 'Hallebardier' }),
  ).toBeTruthy()
  expect(quote.button(confirmName).disabled).toBe(false)

  sendState({ ...initial, armyUpgradeQuote, turn: false }, environment)

  expect(findQuote()).toBeNull()
  expect(command).toHaveBeenCalledExactlyOnceWith(121, garrison.id, 0, 0, 0, 0)
})
