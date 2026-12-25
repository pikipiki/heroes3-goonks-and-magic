import { within } from 'storybook/test'
import { expect, it } from 'vitest'
import { pikeman } from './creature-presentation-fixtures.mjs'
import {
  emptyStack,
  heroExchangeState,
  pikemen,
} from './hero-exchange-fixtures.mjs'
import { playExchange } from './hero-exchange-player-fixtures.mjs'
import { passTime } from './simulated-time-fixture.mjs'

async function retype({ user, quantity }, value) {
  await user.clear(quantity())
  await user.type(quantity(), value)
}

it('shows occupied backpack slots by name and sends both artifact IDs for a swap', async () => {
  const state = heroExchangeState()
  const [sender, receiver] = state.heroExchange.heroes

  sender.slots = [
    {
      slot: 19,
      id: 30,
      name: 'Dagger',
      icon: 11,
      backpack: true,
      destinations: [20],
    },
  ]
  receiver.slots = [
    {
      slot: 20,
      id: 31,
      name: 'Shield',
      icon: 12,
      backpack: true,
      destinations: [19],
    },
  ]

  const { slot, press, pick, command, panel } = playExchange(state, 'en')

  const dagger = slot(0, 0)
  const shield = slot(1, 0)

  expect(
    within(dagger).getByText('Dagger', { ignore: '.ui-visually-hidden *' }),
  ).not.toBeNull()
  expect(shield.getAttribute('aria-label')).toBe('Orrin, Shield')

  await pick(0, 0)
  await pick(1, 0)

  expect(panel.textContent).toContain('Both items will swap heroes.')

  await press('confirm')

  expect(command).toHaveBeenCalledExactlyOnceWith(92, 0, 19, 20, 30, 31)
})

it('keeps the split quantity within the source army limit with a destination selected', async () => {
  const { button, press, pick, openTab, act, quantity, command } =
    playExchange(heroExchangeState())

  await openTab('troops')
  await pick(0, 0)
  await act('split')
  await pick(1, 1)

  expect(quantity().value).toBe('1')
  expect(quantity().max).toBe('5')

  for (let increase = 0; increase < 4; increase++) {
    await press('more')
  }

  expect(quantity().value).toBe('5')
  expect(button('more').disabled).toBe(true)

  await press('less')

  expect(quantity().value).toBe('4')

  await press('confirm')

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 1, 4, 1)
})

it('waits for the requested destination count when a split joins an existing stack', async () => {
  const state = heroExchangeState()
  const { press, pick, openTab, act, command, exchange, panel, button } =
    playExchange(state)

  await openTab('troops')
  await pick(0, 0)
  await act('split')
  await pick(1, 0)
  await press('more')
  await press('confirm')

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 2, 1)

  const partial = structuredClone(state)
  const [sender, receiver] = partial.heroExchange.heroes

  sender.army.slots[0].count = 5
  receiver.army.slots[0].count = 3
  exchange.update(partial)

  expect(button('confirm').disabled).toBe(true)
  expect(panel.textContent).not.toContain('Transfert terminé.')

  await press('confirm')

  expect(command).toHaveBeenCalledOnce()

  const acknowledged = structuredClone(partial)

  acknowledged.heroExchange.heroes[0].army.slots[0].count = 4
  acknowledged.heroExchange.heroes[1].army.slots[0].count = 4
  exchange.update(acknowledged)

  expect(button('confirm')).toBeNull()
  expect(panel.textContent).toContain('Transfert terminé.')
})

it('lets the player prepare a split of a stack when another stack can stay with the hero', async () => {
  const state = heroExchangeState({ troopsOnly: true })

  state.heroExchange.heroes[0].army.slots[1] = {
    id: 3,
    name: 'Archers',
    count: 4,
  }

  const { button, press, pick, act, quantity, command } = playExchange(state)

  await pick(0, 0)
  await act('split')

  expect(quantity().max).toBe('6')

  await press('more')

  expect(quantity().value).toBe('2')
  expect(button('confirm').disabled).toBe(true)
  expect(command).not.toHaveBeenCalled()

  await pick(1, 1)
  await press('confirm')

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 1, 2, 1)
})

it('retains inspection but drops dismissal when the selected army stops belonging to the player', async () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { slot, action, press, pick, command, exchange, user } =
    playExchange(state)

  await pick(0, 0)
  await press('actions')

  expect(action('dismiss')).not.toBeNull()
  expect(action('details')).not.toBeNull()

  const readOnly = structuredClone(state)

  readOnly.heroExchange.heroes[0].owned = false
  exchange.update(readOnly)

  expect(slot(0, 0).getAttribute('aria-pressed')).toBe('true')

  await press('actions')

  expect(action('dismiss')).toBeNull()
  expect(action('split')).toBeNull()

  await user.click(action('details'))

  expect(command).toHaveBeenCalledExactlyOnceWith(41, 21, 0)
})

it('keeps the only stack in the hero army when the player taps the completed recruitment card', async () => {
  const state = heroExchangeState({ joining: true, troopsOnly: true })
  const [waiting, recipient] = state.heroExchange.heroes
  const lastStack = pikemen(1)

  waiting.army.slots = [emptyStack()]
  recipient.army.slots = [lastStack, emptyStack()]

  const { button, slot, press, pick, command } = playExchange(state, 'en')

  await pick(1, 0)

  expect(slot(0, 0).classList.contains('exchange-joining-done')).toBe(true)

  await pick(0, 0)

  expect(slot(1, 0).getAttribute('aria-pressed')).toBe('true')
  expect(button('confirm')).toBeNull()
  expect(command).not.toHaveBeenCalled()

  await pick(1, 1)
  await press('confirm')

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 3, 0, 1, 1, lastStack.id)
})

it.each([
  { view: 'hero exchange', troopsOnly: false, closeCommand: 93 },
  { view: 'army arrangement', troopsOnly: true, closeCommand: 1 },
])(
  'recovers a $view close with no native receipt',
  async ({ troopsOnly, closeCommand }) => {
    const state = heroExchangeState({ troopsOnly })
    const { button, press, command, exchange, panel } = playExchange(state)

    const close = () => button('close')

    await press('close')

    expect(command).toHaveBeenCalledExactlyOnceWith(closeCommand)
    expect(close().disabled).toBe(true)

    await passTime(3999)

    expect(close().disabled).toBe(true)

    await passTime(1)

    expect(close().disabled).toBe(false)

    await press('close')

    expect(command.mock.calls).toEqual([[closeCommand], [closeCommand]])

    exchange.update({ mode: 'map' })
    await passTime(4000)

    expect(panel.isConnected).toBe(false)

    exchange.update(state)

    expect(close().disabled).toBe(false)
  },
)

it('rejects invalid quantities and transfers only a valid split', async () => {
  const state = heroExchangeState()
  const menu = playExchange(state)

  await menu.openTab('troops')
  await menu.pick(0, 0)
  await menu.act('split')
  await menu.pick(1, 0)

  const quantity = menu.quantity()

  expect(quantity.max).toBe('5')

  await retype(menu, '6')

  expect(menu.button('confirm').disabled).toBe(true)

  await retype(menu, '3')
  await menu.press('more')

  expect(menu.quantity().value).toBe('4')

  await menu.press('confirm')

  expect(menu.command).toHaveBeenCalledExactlyOnceWith(
    94,
    0,
    0,
    0,
    4,
    pikeman.id,
  )
})
