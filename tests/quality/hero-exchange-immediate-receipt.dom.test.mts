import { expect, it } from 'vitest'
import { exchangePlayer } from './exchange-player-fixtures.mts'
import {
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mts'

import type { ExchangePlayer } from './exchange-player-fixtures.types.mts'
import type {
  FixtureExchangeState,
  FixturePair,
  MountedExchange,
} from './hero-exchange-fixtures.types.mts'

async function prepareTransfer(): Promise<
  MountedExchange & {
    state: FixtureExchangeState<FixturePair>
    player: ExchangePlayer
  }
> {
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
    const callbackButton = player.confirmation()

    if (callbackButton === null) {
      throw new Error('Missing confirmation button')
    }

    callbackButton.click()
  })
  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, 1)

  const confirmationButton = player.confirmation()

  if (confirmationButton === null) {
    throw new Error('Missing confirmation button')
  }

  expect(confirmationButton.disabled).toBe(true)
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

  const closeButton = player.close()

  if (closeButton === null) {
    throw new Error('Missing close button')
  }

  expect(closeButton.disabled).toBe(false)
})

it('keeps the original order pending if the turn ends before its receipt', async () => {
  const { command, exchange, state, player } = await prepareTransfer()

  await player.confirm()

  const pendingButton = player.confirmation()

  if (pendingButton === null) {
    throw new Error('Missing confirmation button')
  }

  expect(pendingButton.disabled).toBe(true)

  exchange.update({ ...state, turn: false })

  const actions = player.confirmation()

  if (actions === null) {
    throw new Error('Missing transfer actions')
  }

  expect(actions.textContent).toBe('Transferring…')
  expect(actions.disabled).toBe(true)

  const pendingCloseButton = player.close()

  if (pendingCloseButton === null) {
    throw new Error('Missing close button')
  }

  expect(pendingCloseButton.disabled).toBe(true)

  const receipt = structuredClone(state)

  receipt.heroExchange.heroes[0].army.slots[0] = pikemen(1)
  receipt.heroExchange.heroes[1].army.slots[0] = pikemen(7)
  exchange.update({ ...receipt, turn: false })

  expect(player.summary()).toContain('Transfer complete.')

  const completedCloseButton = player.close()

  if (completedCloseButton === null) {
    throw new Error('Missing close button')
  }

  expect(completedCloseButton.disabled).toBe(false)
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, 1)
})
