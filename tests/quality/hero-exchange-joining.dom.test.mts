import { required } from '../../src/browser/required-value.mts'
import { within } from 'storybook/test'
import { expect, it } from 'vitest'
import {
  adviceSelection,
  answerPrompt,
  closeAdvice,
  exchangePlayer,
  openedAdvice,
} from './exchange-player-fixtures.mts'
import { pikeman } from './creature-presentation-fixtures.mts'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mts'
import { passTime } from './simulated-time-fixture.mts'

import type { JoiningExchange } from './hero-exchange-joining.types.mts'

function joiningExchange(language: 'fr' | 'en' = 'fr'): JoiningExchange {
  const state = heroExchangeState({ joining: true, troopsOnly: true })

  state.heroExchange.heroes[0].army.needsLastStack = false

  const menu = mountExchange(state, language)

  return { state, menu, player: exchangePlayer(menu.panel) }
}

it('allows inspection of a waiting stack and asks before leaving it behind', async () => {
  const { menu, player } = joiningExchange()

  await player.tap(0, 0)
  await player.press('Fiche')

  expect(menu.command).toHaveBeenCalledExactlyOnceWith(41, 21, 0)

  await player.leave()

  expect(player.close()).toBeNull()
  expect(player.summary()).toContain('Piquiers × 6')
  expect(document.activeElement).toBe(player.button('Retour'))

  await player.press('Retour')

  expect(menu.command).toHaveBeenCalledTimes(1)

  const initialClose = required(player.close(), 'control')

  expect(initialClose.disabled).toBe(false)

  await player.leave()
  await player.press('Confirmer et terminer')

  expect(menu.command).toHaveBeenLastCalledWith(1)
})

it('allows retrying a hero exchange close after the engine fails to answer', async () => {
  const state = heroExchangeState()
  const { command, exchange, panel } = mountExchange(state, 'fr')
  const player = exchangePlayer(panel)

  await player.leave()
  await passTime(3999)

  const pendingClose = required(player.close(), 'control')

  expect(pendingClose.disabled).toBe(true)

  await player.leave()

  expect(command).toHaveBeenCalledExactlyOnceWith(93)

  await passTime(1)

  const retryClose = required(player.close(), 'control')

  expect(retryClose.disabled).toBe(false)

  await player.leave()

  expect(command.mock.calls).toEqual([[93], [93]])

  exchange.update({ mode: 'map' })
  await passTime(4000)

  if (panel === null) {
    throw new Error('Missing panel')
  }

  expect(panel.isConnected).toBe(false)

  exchange.update(state)

  const finalClose = required(player.close(), 'control')

  expect(finalClose.disabled).toBe(false)
})

it('confirms an English troop merge between two heroes and waits for the updated armies', async () => {
  const state = heroExchangeState()
  const { command, exchange, panel } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  await player.army()
  await player.tap(0, 0)
  await player.choose('Split')
  await player.tap(1, 0)
  await player.user.tripleClick(required(player.amount(), 'amount'))
  await player.user.paste('3')

  expect(player.summary()).toContain('The creatures will join the other hero.')
  expect(command).not.toHaveBeenCalled()

  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 3, pikeman.id)

  const mergingClose = required(player.close(), 'control')

  expect(mergingClose.disabled).toBe(true)

  const [sender, recipient] = state.heroExchange.heroes

  sender.army.slots[0] = pikemen(3)
  recipient.army.slots[0] = pikemen(5)
  exchange.update(state)

  const mergedClose = required(player.close(), 'control')

  expect(mergedClose.disabled).toBe(false)
  expect(command).toHaveBeenCalledOnce()
})

it.each<['fr' | 'en', string]>([
  ['fr', 'Piquiers va rejoindre'],
  ['en', 'Piquiers will join'],
])(
  'shows the arriving stack after transfer in %s and lets the player close',
  async (language, joinedLabel) => {
    const { menu, player, state } = joiningExchange(language)

    await player.tap(0, 0)
    await player.tap(1, 0)
    await player.confirm()

    expect(menu.command).toHaveBeenCalledExactlyOnceWith(
      94,
      0,
      0,
      0,
      6,
      pikeman.id,
    )

    const [waiting, recipient] = state.heroExchange.heroes

    waiting.army.slots[0] = emptyStack()
    recipient.army.slots[0] = pikemen(7)
    menu.exchange.update(state)

    const joinedStack = required(player.stack(0, 0), 'control')

    expect(joinedStack.textContent).toContain(joinedLabel)

    const waitingClose = required(player.close(), 'control')

    expect(waitingClose.disabled).toBe(true)

    recipient.army.slots[0] = pikemen(8)
    menu.exchange.update(state)
    await player.leave()

    expect(menu.command).toHaveBeenLastCalledWith(1)
  },
)

it.each<['fr' | 'en', string, string]>([
  ['fr', 'Les deux troupes vont être échangées.', 'Échange effectué.'],
  ['en', 'Both units will swap places.', 'Swap done.'],
])(
  'confirms an exchange with creatures remaining in %s',
  async (language, swapMessage, finishMessage) => {
    const { menu, player, state } = joiningExchange(language)
    const archer = { ...pikeman, id: 8, name: 'Archer', count: 2 }
    const [waiting, recipient] = state.heroExchange.heroes

    recipient.army.slots[0] = archer
    menu.exchange.update(state)
    await player.tap(0, 0)
    await player.tap(1, 0)

    expect(player.summary()).toContain(swapMessage)

    await player.confirm()

    expect(menu.command).toHaveBeenCalledExactlyOnceWith(
      94,
      0,
      0,
      0,
      6,
      pikeman.id,
    )

    waiting.army.slots[0] = archer
    recipient.army.slots[0] = pikemen(6)
    menu.exchange.update(state)

    expect(
      player.findButton(/^(?:Transfer nothing|Ne rien transférer)$/u),
    ).toBeNull()

    const swappedStack = required(player.stack(0, 0), 'control')

    expect(swappedStack.textContent).toContain('Archer')

    await player.tap(0, 0)
    await player.tap(0, 0)

    expect(player.summary()).toContain(finishMessage)

    await player.confirm()
    await player.confirm()

    expect(menu.command).toHaveBeenCalledTimes(2)
    expect(menu.command).toHaveBeenNthCalledWith(2, 1)

    await passTime(4000)

    const swappedClose = required(player.close(), 'control')

    expect(swappedClose.disabled).toBe(false)
    expect(player.summary()).toContain(finishMessage)

    await player.confirm()

    expect(menu.command.mock.calls.slice(1)).toEqual([[1], [1]])
  },
)

it('preselects the recommended slot and still requires explicit confirmation', async () => {
  const { menu, player } = joiningExchange()

  await player.askAdvice()

  const adviceDialog = required(openedAdvice(), 'control')

  expect(adviceDialog.open).toBe(true)

  const selectionDialog = required(openedAdvice(), 'advice')

  expect(
    within(selectionDialog).getByRole('heading', { level: 1 }).textContent,
  ).toContain('Piquiers × 6')

  await player.user.click(required(adviceSelection(), 'selection'))

  expect(menu.command).not.toHaveBeenCalled()

  const selectedConfirmation = required(player.confirmation(), 'control')

  expect(selectedConfirmation.disabled).toBe(false)

  await player.confirm()

  expect(menu.command).toHaveBeenCalledExactlyOnceWith(
    94,
    0,
    0,
    0,
    6,
    pikeman.id,
  )
})

it('keeps the only creature when advice suggests placing it in an empty slot', async () => {
  const state = heroExchangeState({ troopsOnly: true })
  const [donor, recipient] = state.heroExchange.heroes

  donor.army.slots = [pikemen(1), emptyStack()]
  recipient.army.slots = [emptyStack()]

  const menu = mountExchange(state)
  const player = exchangePlayer(menu.panel)

  await player.askAdvice()

  const advice = required(openedAdvice(), 'advice')

  expect(advice.textContent).toContain('ajouter dans un emplacement libre')
  expect(adviceSelection()).toBeNull()

  await closeAdvice()

  expect(player.confirmation()).toBeNull()

  const onlyStack = required(player.stack(0, 0), 'control')

  expect(onlyStack.textContent).toContain('Piquiers')
  expect(menu.command).not.toHaveBeenCalled()
})

it('allows retrying the close action if the native garrison reply is delayed', async () => {
  const state = heroExchangeState({ troopsOnly: true, garrison: true })
  const menu = mountExchange(state)
  const player = exchangePlayer(menu.panel)

  await player.leave()

  const delayedClose = required(player.close(), 'control')

  expect(delayedClose.disabled).toBe(true)

  await passTime(4000)

  const enabledClose = required(player.close(), 'control')

  expect(enabledClose.disabled).toBe(false)

  await player.leave()

  expect(menu.command.mock.calls).toEqual([[1], [1]])
})

it('keeps waiting creatures on cancellation and explicitly confirms skipping them', async () => {
  const { menu, player } = joiningExchange()

  await player.press('Ne rien transférer')
  await answerPrompt('Annuler')

  expect(menu.command).not.toHaveBeenCalled()

  const availableStack = required(player.stack(0, 0), 'control')

  expect(availableStack.disabled).toBe(false)

  await player.press('Ne rien transférer')
  await answerPrompt('Ne rien transférer')

  expect(menu.command).toHaveBeenCalledExactlyOnceWith(1)

  const cancelledStack = required(player.stack(0, 0), 'control')

  expect(cancelledStack.disabled).toBe(true)

  await passTime(4000)

  const restoredStack = required(player.stack(0, 0), 'control')

  expect(restoredStack.disabled).toBe(false)

  await player.press('Ne rien transférer')
  await answerPrompt('Ne rien transférer')

  expect(menu.command.mock.calls).toEqual([[1], [1]])
})

it('waits for native confirmation of a dismissed stack and protects the last one', async () => {
  const state = heroExchangeState({ troopsOnly: true, garrison: true })

  state.heroExchange.heroes[0].army.slots[1] = {
    ...pikeman,
    id: 8,
    name: 'Archer',
    count: 2,
  }

  const menu = mountExchange(state, 'en')
  const player = exchangePlayer(menu.panel)

  await player.tap(0, 1)
  await player.choose('Dismiss')
  await answerPrompt('Cancel')

  expect(menu.command).not.toHaveBeenCalled()

  await player.choose('Dismiss')
  await answerPrompt('Dismiss')

  expect(menu.command).toHaveBeenCalledExactlyOnceWith(113, 21, 1, 8, 2)

  const dismissedStack = required(player.stack(0, 0), 'control')

  expect(dismissedStack.disabled).toBe(true)

  state.heroExchange.heroes[0].army.slots[1] = emptyStack()
  menu.exchange.update(state)

  expect(player.summary()).toContain('Unit dismissed.')

  await player.tap(0, 0)

  expect((await player.openActions('Dismiss')).disabled).toBe(true)
})

it.each([
  'lost turn',
  'changed troop count',
  'last remaining troop',
  'replaced hero',
  'replaced troop type',
])('discards a stale dismissal after %s', async (change) => {
  const state = heroExchangeState({ troopsOnly: true, garrison: true })

  state.heroExchange.heroes[0].army.slots[1] = {
    ...pikeman,
    id: 8,
    name: 'Archer',
    count: 2,
  }

  const menu = mountExchange(state, 'en')
  const player = exchangePlayer(menu.panel)

  await player.tap(0, 1)
  await player.choose('Dismiss')

  const changedState = structuredClone(state)
  const changedHero = changedState.heroExchange.heroes[0]
  const changedSlots = changedHero.army.slots

  if (change === 'lost turn') changedState.turn = false

  if (change === 'changed troop count')
    required(changedSlots[1], 'archer').count = 3

  if (change === 'last remaining troop') changedSlots[0] = emptyStack()

  if (change === 'replaced hero') changedHero.id = 42

  if (change === 'replaced troop type')
    required(changedSlots[1], 'archer').id = 92

  menu.exchange.update(changedState)
  await answerPrompt('Dismiss')

  expect(menu.command).not.toHaveBeenCalled()

  const archerStack = required(player.stack(0, 1), 'control')

  expect(archerStack.textContent).toContain('Archer')
})
