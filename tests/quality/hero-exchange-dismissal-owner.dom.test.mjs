import { expect, it } from 'vitest'
import { answerPrompt, exchangePlayer } from './exchange-player-fixtures.mjs'
import {
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'

it('requires a new dismissal confirmation after the army owner changes', async () => {
  const initial = heroExchangeState({ troopsOnly: true })

  initial.heroExchange.heroes[0].army.slots[1] = pikemen(2)

  const { command, exchange, panel } = mountExchange(initial, 'en')
  const player = exchangePlayer(panel)

  await player.tap(0, 0)
  await player.choose('Dismiss')

  const received = structuredClone(initial)
  const replacementArmy = received.heroExchange.heroes[0]

  replacementArmy.id = 42
  exchange.update(received)

  await answerPrompt('Dismiss')

  expect(command).not.toHaveBeenCalled()
  expect(player.selection()).toBeUndefined()

  await player.tap(0, 0)
  await player.choose('Dismiss')
  await answerPrompt('Dismiss')

  expect(command).toHaveBeenCalledExactlyOnceWith(113, 42, 0, pikemen(6).id, 6)
})
