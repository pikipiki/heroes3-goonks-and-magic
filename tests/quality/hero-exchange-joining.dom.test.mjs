import { within } from 'storybook/test'
import { expect, it } from 'vitest'
import {
  adviceSelection,
  answerPrompt,
  closeAdvice,
  exchangePlayer,
  openedAdvice,
} from './exchange-player-fixtures.mjs'
import { pikeman } from './creature-presentation-fixtures.mjs'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'
import { passTime } from './simulated-time-fixture.mjs'

function joiningExchange(language = 'fr') {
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
  expect(player.close().disabled).toBe(false)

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

  expect(player.close().disabled).toBe(true)

  await player.leave()

  expect(command).toHaveBeenCalledExactlyOnceWith(93)

  await passTime(1)

  expect(player.close().disabled).toBe(false)

  await player.leave()

  expect(command.mock.calls).toEqual([[93], [93]])

  exchange.update({ mode: 'map' })
  await passTime(4000)

  expect(panel.isConnected).toBe(false)

  exchange.update(state)

  expect(player.close().disabled).toBe(false)
})

it('confirms an English troop merge between two heroes and waits for the updated armies', async () => {
  const state = heroExchangeState()
  const { command, exchange, panel } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  await player.army()
  await player.tap(0, 0)
  await player.choose('Split')
  await player.tap(1, 0)
  await player.user.tripleClick(player.amount())
  await player.user.paste('3')

  expect(player.summary()).toContain('The creatures will join the other hero.')
  expect(command).not.toHaveBeenCalled()

  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 3, pikeman.id)
  expect(player.close().disabled).toBe(true)

  const [sender, recipient] = state.heroExchange.heroes

  sender.army.slots[0] = pikemen(3)
  recipient.army.slots[0] = pikemen(5)
  exchange.update(state)

  expect(player.close().disabled).toBe(false)
  expect(command).toHaveBeenCalledOnce()
})

it.each([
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

    expect(player.stack(0, 0).textContent).toContain(joinedLabel)
    expect(player.close().disabled).toBe(true)

    recipient.army.slots[0] = pikemen(8)
    menu.exchange.update(state)
    await player.leave()

    expect(menu.command).toHaveBeenLastCalledWith(1)
  },
)

it.each([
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
    expect(player.stack(0, 0).textContent).toContain('Archer')

    await player.tap(0, 0)
    await player.tap(0, 0)

    expect(player.summary()).toContain(finishMessage)

    await player.confirm()
    await player.confirm()

    expect(menu.command).toHaveBeenCalledTimes(2)
    expect(menu.command).toHaveBeenNthCalledWith(2, 1)

    await passTime(4000)

    expect(player.close().disabled).toBe(false)
    expect(player.summary()).toContain(finishMessage)

    await player.confirm()

    expect(menu.command.mock.calls.slice(1)).toEqual([[1], [1]])
  },
)

it('preselects the recommended slot and still requires explicit confirmation', async () => {
  const { menu, player } = joiningExchange()

  await player.askAdvice()

  expect(openedAdvice().open).toBe(true)
  expect(
    within(openedAdvice()).getByRole('heading', { level: 1 }).textContent,
  ).toContain('Piquiers × 6')

  await player.user.click(adviceSelection())

  expect(menu.command).not.toHaveBeenCalled()
  expect(player.confirmation().disabled).toBe(false)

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

  const advice = openedAdvice()

  expect(advice.textContent).toContain('ajouter dans un emplacement libre')
  expect(adviceSelection()).toBeNull()

  await closeAdvice()

  expect(player.confirmation()).toBeNull()
  expect(player.stack(0, 0).textContent).toContain('Piquiers')
  expect(menu.command).not.toHaveBeenCalled()
})

it('allows retrying the close action if the native garrison reply is delayed', async () => {
  const state = heroExchangeState({ troopsOnly: true, garrison: true })
  const menu = mountExchange(state)
  const player = exchangePlayer(menu.panel)

  await player.leave()

  expect(player.close().disabled).toBe(true)

  await passTime(4000)

  expect(player.close().disabled).toBe(false)

  await player.leave()

  expect(menu.command.mock.calls).toEqual([[1], [1]])
})

it('keeps waiting creatures on cancellation and explicitly confirms skipping them', async () => {
  const { menu, player } = joiningExchange()

  await player.press('Ne rien transférer')
  await answerPrompt('Annuler')

  expect(menu.command).not.toHaveBeenCalled()
  expect(player.stack(0, 0).disabled).toBe(false)

  await player.press('Ne rien transférer')
  await answerPrompt('Ne rien transférer')

  expect(menu.command).toHaveBeenCalledExactlyOnceWith(1)
  expect(player.stack(0, 0).disabled).toBe(true)

  await passTime(4000)

  expect(player.stack(0, 0).disabled).toBe(false)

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
  expect(player.stack(0, 0).disabled).toBe(true)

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

  if (change === 'changed troop count') changedSlots[1].count = 3

  if (change === 'last remaining troop') changedSlots[0] = emptyStack()

  if (change === 'replaced hero') changedHero.id = 42

  if (change === 'replaced troop type') changedSlots[1].id = 92

  menu.exchange.update(changedState)
  await answerPrompt('Dismiss')

  expect(menu.command).not.toHaveBeenCalled()
  expect(player.stack(0, 1).textContent).toContain('Archer')
})
