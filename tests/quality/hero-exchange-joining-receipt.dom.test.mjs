import { screen } from 'storybook/test'
import { expect, it } from 'vitest'
import {
  emptyStack,
  heroExchangeState,
  pikemen,
} from './hero-exchange-fixtures.mjs'
import { otherDialogs, playExchange } from './hero-exchange-player-fixtures.mjs'
import { passTime } from './simulated-time-fixture.mjs'

function joiningExchange() {
  const state = heroExchangeState({ joining: true, troopsOnly: true })

  state.heroExchange.heroes[0].army.needsLastStack = false

  return { state, menu: playExchange(state, 'en') }
}

async function cancelConfirmation({ user, panel }) {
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

  expect(menu.panel.textContent).toContain('Transfer not confirmed.')

  await menu.press('reset')

  expect(menu.button('joined')).toBeNull()
  expect(menu.button('skip').disabled).toBe(false)
  expect(menu.slot(0, 0).textContent).toContain('Piquiers')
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

  expect(menu.slot(0, 0).textContent).toContain('Piquiers')
  expect(menu.slot(1, 1).textContent).toContain('Piquiers')
  expect(menu.button('joined')).toBeNull()
  expect(menu.button('skip').disabled).toBe(false)
})
