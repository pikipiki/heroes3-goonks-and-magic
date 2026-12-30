import { within } from 'storybook/test'
import { expect, it } from 'vitest'
import { heroExchangeState } from './hero-exchange-fixtures.mjs'
import { playExchange } from './hero-exchange-player-fixtures.mjs'
import { passTime } from './simulated-time-fixture.mts'

it('keeps the original exchange locked while a campaign receipt is still pending', async () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { button, inventory, press, command, exchange, panel } = playExchange(
    state,
    'en',
  )

  await press('close')

  expect(command).toHaveBeenCalledExactlyOnceWith(1)

  exchange.showMobile()

  const domFixtureElement1 = button('close')

  if (!(domFixtureElement1 instanceof HTMLButtonElement)) {
    throw new Error('Expected fixture element')
  }

  expect(domFixtureElement1.disabled).toBe(true)

  const heldMap = { mode: 'map', campaignPending: true }

  expect(exchange.hold(heldMap)).toBe(true)

  const previous = button('close')

  if (!(previous instanceof HTMLButtonElement)) {
    throw new Error('Expected fixture element')
  }

  expect(previous.disabled).toBe(true)

  exchange.showMobile()

  const domFixtureElement2 = button('close')

  if (!(domFixtureElement2 instanceof HTMLButtonElement)) {
    throw new Error('Expected fixture element')
  }

  expect(domFixtureElement2.disabled).toBe(true)

  const original = inventory(0)

  await passTime(4_001)

  expect(inventory(0)).toBe(original)

  if (panel === null) {
    throw new Error('Missing exchange panel')
  }

  expect(panel.isConnected).toBe(true)

  const controls = [
    ...within(panel).queryAllByRole<HTMLButtonElement>('button'),
    ...within(panel).queryAllByRole<HTMLInputElement>('spinbutton'),
  ]

  expect(controls.length).toBeGreaterThan(0)
  expect(controls.every((control) => control.disabled)).toBe(true)

  await press('close')

  expect(command).toHaveBeenCalledTimes(1)

  exchange.update(state)

  const domFixtureElement3 = button('close')

  if (!(domFixtureElement3 instanceof HTMLButtonElement)) {
    throw new Error('Expected fixture element')
  }

  expect(domFixtureElement3.disabled).toBe(false)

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

  const domFixtureElement4 = button('confirm')

  if (!(domFixtureElement4 instanceof HTMLButtonElement)) {
    throw new Error('Expected fixture element')
  }

  expect(domFixtureElement4.disabled).toBe(true)

  const domFixtureElement5 = button('close')

  if (!(domFixtureElement5 instanceof HTMLButtonElement)) {
    throw new Error('Expected fixture element')
  }

  expect(domFixtureElement5.disabled).toBe(true)

  await press('confirm')

  expect(command).toHaveBeenCalledTimes(1)

  exchange.update({ mode: 'map' })

  if (panel === null) {
    throw new Error('Missing exchange panel')
  }

  expect(panel.isConnected).toBe(false)

  if (original === undefined) {
    throw new Error('Missing exchange source')
  }

  expect(original.isConnected).toBe(false)
  expect(command).toHaveBeenCalledTimes(1)
})
