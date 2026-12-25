import { screen } from 'storybook/test'
import { expect, it } from 'vitest'
import {
  announceDialogClosed,
  sendCompatibilityClick,
} from './browser-signal-fixtures.mjs'
import { answerPrompt, exchangePlayer } from './exchange-player-fixtures.mjs'
import { editUnrelatedField, playerControls } from './mobile-user-fixtures.mjs'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'
import { passTime } from './simulated-time-fixture.mjs'

function buildEquipmentAndTroopState() {
  return heroExchangeState({
    heroes: [
      {
        id: 21,
        name: 'Lys',
        owned: true,
        army: { needsLastStack: true, slots: [pikemen(6), emptyStack()] },
        slots: [
          {
            slot: 99,
            id: 30,
            name: 'Mystic Orb',
            icon: 11,
            backpack: false,
            destinations: [99],
          },
          { slot: 100, id: 31, name: 'Locked Ring', icon: 12, backpack: false },
        ],
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: {
          needsLastStack: false,
          slots: [{ id: 2, name: 'Archers', count: 3 }, emptyStack()],
        },
        slots: [
          {
            slot: 99,
            id: 40,
            name: 'Shield',
            icon: 14,
            backpack: false,
            destinations: [99],
          },
          {
            slot: 101,
            id: undefined,
            name: '',
            backpack: true,
            destinations: [],
          },
        ],
      },
    ],
  })
}

it('covers English equipment swaps, missing target id fallback, and duplicate update no-op', async () => {
  const state = buildEquipmentAndTroopState()
  const { panel, exchange, command } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  await player.pick('Lys', 'Mystic Orb')
  await player.pick('Orrin', 'Shield')

  expect(player.summary()).toContain('Both items will swap heroes.')

  await player.pick('Lys', 'Locked Ring')

  expect(player.summary()).toContain('No compatible slot on the other hero.')

  const openTargetState = structuredClone(state)

  openTargetState.heroExchange.heroes[0].slots[0].destinations = [101]
  exchange.update(openTargetState)
  await player.pick('Lys', 'Mystic Orb')
  await player.pick('Orrin', 'Place in backpack')

  expect(player.summary()).toContain('The item will join the other hero.')

  await player.press('Confirm transfer')

  expect(command).toHaveBeenCalledWith(92, 0, 99, 101, 30, -1)

  const idleState = structuredClone(openTargetState)

  idleState.heroExchange.heroes[1].slots[1] = {
    slot: 101,
    id: 30,
    name: 'Mystic Orb',
    icon: 11,
    backpack: true,
    destinations: [],
  }
  exchange.update(idleState)
  exchange.update(idleState)

  expect(player.summary()).toContain('Transfer complete.')

  await player.leave()

  expect(command).toHaveBeenCalledWith(93)
})

it('covers English split controls and quantity steppers without destination', async () => {
  const state = buildEquipmentAndTroopState()
  const { panel, command } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  await player.army()
  await player.pick('Lys', 'Piquiers, 6')
  await player.openActions('Split')
  await player.user.click(screen.getByRole('menu', { name: 'Unit actions' }))

  expect(player.button('Actions').ariaExpanded).toBe('false')
  expect(command).not.toHaveBeenCalled()

  await player.choose('Split')
  await player.user.clear(player.amount())

  expect(player.button('Confirm').disabled).toBe(true)

  await player.press('No split')
  await player.choose('Split')

  expect(player.amount().value).toBe('2')

  await player.press('Increase quantity')
  await player.press('Increase quantity')
  await player.press('Increase quantity')

  expect(player.amount().value).toBe('5')
  expect(player.button('Increase quantity').disabled).toBe(true)
})

it('summarizes a troop swap after an abandoned split', async () => {
  const { panel } = mountExchange(buildEquipmentAndTroopState(), 'en')
  const player = exchangePlayer(panel)

  await player.army()
  await player.pick('Lys', 'Piquiers, 6')
  await player.choose('Split')
  await player.press('No split')
  await player.pick('Orrin', 'Archers, 3')

  expect(player.summary()).toContain('Both units will swap heroes.')
})

it('covers French dismissal receipt and timeout, closing re-render, and ignored events', async () => {
  const state = heroExchangeState({
    troopsOnly: true,
    heroes: [
      {
        id: 21,
        name: 'Lys',
        owned: true,
        army: { needsLastStack: true, slots: [pikemen(1)] },
        slots: [],
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: { needsLastStack: true, slots: [pikemen(4), pikemen(5)] },
        slots: [],
      },
    ],
  })
  const { panel, exchange, command } = mountExchange(state, 'fr')
  const player = exchangePlayer(panel)

  await player.pick('Créatures proposées', 'Piquiers, 1')

  expect(player.summary()).toContain(
    'Chaque héros doit garder au moins une créature.',
  )

  await player.press('Désélection')

  await player.pick('Orrin', 'Piquiers, 4')
  await player.choose('Faire partir')
  await answerPrompt('Renvoyer')

  expect(command).toHaveBeenCalledWith(113, 24, 0, pikemen(4).id, 4)

  await passTime(8000)

  expect(player.summary()).toContain('Renvoi non confirmé. Réessaie.')

  await player.pick('Orrin', 'Piquiers, 4')
  await player.choose('Faire partir')
  await answerPrompt('Renvoyer')

  const dismissedState = structuredClone(state)

  dismissedState.heroExchange.heroes[1].army.slots[0] = emptyStack()
  exchange.update(dismissedState)

  expect(player.summary()).toContain('Troupe renvoyée.')

  await editUnrelatedField(player.user, panel)
  await player.user.click(panel)

  expect(command).toHaveBeenCalledTimes(2)

  await player.leave()

  expect(command).toHaveBeenLastCalledWith(1)

  const whileClosing = structuredClone(dismissedState)

  whileClosing.heroExchange.heroes[1].army.slots[1] = pikemen(3)
  exchange.update(whileClosing)

  expect(player.close().disabled).toBe(true)

  sendCompatibilityClick(player.close())

  expect(command).toHaveBeenCalledTimes(3)
})

it('requires a new dismissal confirmation when the native troop count changes', async () => {
  const state = heroExchangeState({ troopsOnly: true })

  state.heroExchange.heroes[0].army.slots[1] = pikemen(2)

  const { panel, exchange, command } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  const promptText = async () => {
    await player.choose('Dismiss')

    return screen.getByRole('dialog').textContent
  }

  await player.pick('Available creatures', 'Piquiers, 6')

  expect(await promptText()).toContain('Piquiers × 6')

  const updated = structuredClone(state)

  updated.heroExchange.heroes[0].army.slots[0] = pikemen(4)
  exchange.update(updated)
  await answerPrompt('Dismiss')

  expect(command).not.toHaveBeenCalled()
  expect(player.selection()).toBe('Piquiers × 4')
  expect(await promptText()).toContain('Piquiers × 4')

  await answerPrompt('Dismiss')

  expect(command).toHaveBeenCalledExactlyOnceWith(113, 21, 0, pikemen(4).id, 4)
})

it('provides a fallback description when joining has no troops', async () => {
  const emptyJoining = heroExchangeState({
    troopsOnly: true,
    joining: true,
    heroes: [
      {
        id: 90,
        name: 'Waiting',
        owned: true,
        army: { needsLastStack: false, slots: [emptyStack()] },
        slots: [],
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: { needsLastStack: true, slots: [pikemen(3)] },
        slots: [],
      },
    ],
  })
  const { panel } = mountExchange(emptyJoining, 'en')

  expect(panel.textContent).toContain('Unit will join your army')
})

function armyWithAdvice() {
  return heroExchangeState({
    troopsOnly: true,
    joining: true,
    heroes: [
      {
        id: 90,
        name: 'Waiting',
        owned: true,
        army: {
          needsLastStack: false,
          slots: [
            { id: 12, name: 'Angels', count: 10, level: 7, value: 5000 },
            { id: 1, name: 'Peasants', count: 1, level: 1, value: 15 },
          ],
        },
        slots: [],
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: {
          needsLastStack: true,
          slots: [
            { id: 2, name: 'Pikemen', count: 5, level: 1, value: 80 },
            { id: 3, name: 'Archers', count: 5, level: 2, value: 120 },
            { id: 4, name: 'Griffins', count: 5, level: 3, value: 240 },
            { id: 5, name: 'Swordsmen', count: 5, level: 4, value: 360 },
            { id: 6, name: 'Monks', count: 5, level: 5, value: 480 },
            { id: 7, name: 'Cavaliers', count: 5, level: 6, value: 900 },
            { id: 8, name: 'Champions', count: 5, level: 6, value: 1200 },
          ],
        },
        slots: [],
      },
    ],
  })
}

it('can cancel finishing and shows advice for a unit with no target', async () => {
  const { panel } = mountExchange(armyWithAdvice(), 'en')
  const player = exchangePlayer(panel)

  await player.leave()

  expect(player.summary()).toContain(
    'Finish without these units: Angels × 10, Peasants × 1',
  )

  await player.press('Back')

  await player.press(/^Peasants : /u)

  const noTargetDialog = screen.getByRole('dialog', { name: 'Peasants × 1' })

  await playerControls(noTargetDialog).press('Close')

  expect(noTargetDialog.open).toBe(false)

  announceDialogClosed(noTargetDialog)

  expect(noTargetDialog.isConnected).toBe(false)
})

it('discards an advice selection after the native exchange takes over', async () => {
  const adviceState = armyWithAdvice()
  const { panel, exchange } = mountExchange(adviceState, 'en')
  const player = exchangePlayer(panel)

  await player.press(/^Angels : /u)

  expect(screen.getByRole('dialog', { name: 'Angels × 10' })).toBeTruthy()

  const staleClassic = structuredClone(adviceState)

  staleClassic.turn = false
  staleClassic.heroExchange.classicOnly = true
  exchange.update(staleClassic)

  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.queryByRole('heading', { name: 'Angels × 10' })).toBeNull()
})
