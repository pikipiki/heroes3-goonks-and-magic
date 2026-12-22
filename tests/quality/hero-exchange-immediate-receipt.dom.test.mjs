import { expect, it } from 'vitest'
import { signalFromChild } from './dom-signal-fixtures.mjs'
import { exchangePlayer } from './exchange-player-fixtures.mjs'
import {
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'

async function prepareTransfer() {
  const state = heroExchangeState({ troopsOnly: true })
  const view = mountExchange(state, 'en')
  const player = exchangePlayer(view.panel)
  await player.tap(0, 0)
  await player.tap(1, 0)
  return { state, player, ...view }
}

it('prevents a second troop order during a synchronous native callback', async () => {
  const { command, player } = await prepareTransfer()
  command.mockImplementationOnce(() => {
    signalFromChild(player.confirmation(), 'click')
  })
  await player.confirm()
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, 1)
  expect(player.confirmation().disabled).toBe(true)
})

it('preserves the receipt when the engine confirms a transfer synchronously', async () => {
  const { command, exchange, state, player } = await prepareTransfer()
  const receipt = structuredClone(state)
  receipt.heroExchange.heroes[0].army.slots[0] = pikemen(1)
  receipt.heroExchange.heroes[1].army.slots[0] = pikemen(7)
  command.mockImplementationOnce(() => exchange.update(receipt))
  await player.confirm()
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, 1)
  expect(player.summary()).toContain('Transfer complete.')
  expect(player.close().disabled).toBe(false)
})

it('keeps the original order pending if the turn ends before its receipt', async () => {
  const { command, exchange, state, player } = await prepareTransfer()
  await player.confirm()
  expect(player.confirmation().disabled).toBe(true)

  exchange.update({ ...state, turn: false })
  const actions = player.confirmation()
  expect(actions.textContent).toBe('Transferring…')
  expect(actions.disabled).toBe(true)
  expect(player.close().disabled).toBe(true)

  const receipt = structuredClone(state)
  receipt.heroExchange.heroes[0].army.slots[0] = pikemen(1)
  receipt.heroExchange.heroes[1].army.slots[0] = pikemen(7)
  exchange.update({ ...receipt, turn: false })
  expect(player.summary()).toContain('Transfer complete.')
  expect(player.close().disabled).toBe(false)
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, 1)
})
