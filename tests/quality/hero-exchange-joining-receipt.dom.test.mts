import { screen } from 'storybook/test'
import { expect, it } from 'vitest'
import {
  emptyStack,
  heroExchangeState,
  pikemen,
} from './hero-exchange-fixtures.mts'
import { otherDialogs, playExchange } from './hero-exchange-player-fixtures.mjs'
import { passTime } from './simulated-time-fixture.mts'

import type {
  FixtureExchangeState,
  FixturePair,
} from './hero-exchange-fixtures.types.mts'

function joiningExchange(): {
  state: FixtureExchangeState<FixturePair>
  menu: ReturnType<typeof playExchange>
} {
  const state = heroExchangeState({ joining: true, troopsOnly: true })

  state.heroExchange.heroes[0].army.needsLastStack = false

  return { state, menu: playExchange(state, 'en') }
}

async function cancelConfirmation({
  user,
  panel,
}: ReturnType<typeof playExchange>): Promise<void> {
  expect(otherDialogs(panel)).toHaveLength(1)

  await user.click(screen.getByRole('button', { name: 'Cancel' }))
  await passTime(500)
}

it('requires explicit confirmation to leave waiting troops behind when the transfer was never received', async () => {
  const { menu } = joiningExchange()

  await menu.pick(0, 0)
  await menu.pick(1, 0)
  await menu.press('confirm')

  await passTime(8000)

  if (menu.panel === null) {
    throw new Error('Missing exchange panel')
  }

  expect(menu.panel.textContent).toContain('Transfer not confirmed.')

  await menu.press('reset')

  expect(menu.button('joined')).toBeNull()

  const resetSkip = menu.button('skip')

  if (!(resetSkip instanceof HTMLButtonElement)) {
    throw new Error('Missing resetSkip')
  }

  expect(resetSkip.disabled).toBe(false)

  const waitingStack = menu.slot(0, 0)

  if (waitingStack === undefined) {
    throw new Error('Missing waitingStack')
  }

  expect(waitingStack.textContent).toContain('Piquiers')
  expect(menu.command).toHaveBeenCalledTimes(1)

  await menu.press('skip')
  await cancelConfirmation(menu)

  expect(otherDialogs(menu.panel)).toEqual([])
  expect(menu.command).toHaveBeenCalledTimes(1)
})

it('keeps waiting troops unconfirmed after rearranging the receiving army', async () => {
  const { state, menu } = joiningExchange()

  await menu.pick(1, 0)
  await menu.pick(1, 1)
  await menu.press('confirm')

  expect(menu.command).toHaveBeenCalledExactlyOnceWith(
    94,
    3,
    0,
    1,
    2,
    pikemen(2).id,
  )

  const next = structuredClone(state)

  next.heroExchange.heroes[1].army.slots = [emptyStack(), pikemen(2)]
  menu.exchange.update(next)

  const originalStack = menu.slot(0, 0)

  if (originalStack === undefined) {
    throw new Error('Missing originalStack')
  }

  expect(originalStack.textContent).toContain('Piquiers')

  const receivingStack = menu.slot(1, 1)

  if (receivingStack === undefined) {
    throw new Error('Missing receivingStack')
  }

  expect(receivingStack.textContent).toContain('Piquiers')
  expect(menu.button('joined')).toBeNull()

  const armySkip = menu.button('skip')

  if (!(armySkip instanceof HTMLButtonElement)) {
    throw new Error('Missing armySkip')
  }

  expect(armySkip.disabled).toBe(false)
})
