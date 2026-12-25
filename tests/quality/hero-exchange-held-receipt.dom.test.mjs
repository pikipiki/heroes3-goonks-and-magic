import { within } from 'storybook/test'
import { expect, it } from 'vitest'
import { heroExchangeState } from './hero-exchange-fixtures.mjs'
import { playExchange } from './hero-exchange-player-fixtures.mjs'
import { passTime } from './simulated-time-fixture.mjs'

it('keeps the original exchange locked while a campaign receipt is still pending', async () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { button, inventory, press, command, exchange, panel } = playExchange(
    state,
    'en',
  )

  await press('close')

  expect(command).toHaveBeenCalledExactlyOnceWith(1)

  exchange.showMobile()

  expect(button('close').disabled).toBe(true)

  const heldMap = { mode: 'map', campaignPending: true }

  expect(exchange.hold(heldMap)).toBe(true)

  const previous = button('close')

  expect(previous.disabled).toBe(true)

  exchange.showMobile()

  expect(button('close').disabled).toBe(true)

  const original = inventory(0)

  await passTime(4_001)

  expect(inventory(0)).toBe(original)
  expect(panel.isConnected).toBe(true)

  const controls = [
    ...within(panel).queryAllByRole('button'),
    ...within(panel).queryAllByRole('spinbutton'),
  ]

  expect(controls.length).toBeGreaterThan(0)
  expect(controls.every((control) => control.disabled)).toBe(true)

  await press('close')

  expect(command).toHaveBeenCalledTimes(1)

  exchange.update(state)

  expect(button('close').disabled).toBe(false)

  await press('close')

  expect(command.mock.calls).toEqual([[1], [1]])
})

it('keeps the in-flight troop transfer locked until the campaign map returns', async () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { button, inventory, press, pick, command, exchange, panel } =
    playExchange(state, 'en')

  await pick(0, 0)
  await pick(1, 0)
  await press('confirm')

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, 1)

  const heldMap = { mode: 'map', campaignPending: true }

  expect(exchange.hold(heldMap)).toBe(true)

  const original = inventory(0)

  await passTime(8_001)

  expect(inventory(0)).toBe(original)
  expect(button('confirm').disabled).toBe(true)
  expect(button('close').disabled).toBe(true)

  await press('confirm')

  expect(command).toHaveBeenCalledTimes(1)

  exchange.update({ mode: 'map' })

  expect(panel.isConnected).toBe(false)
  expect(original.isConnected).toBe(false)
  expect(command).toHaveBeenCalledTimes(1)
})
