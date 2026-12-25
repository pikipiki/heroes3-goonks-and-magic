import { within } from 'storybook/test'
import { expect, it } from 'vitest'
import {
  adviceSelection,
  closeAdvice,
  exchangePlayer,
  openedAdvice,
} from './exchange-player-fixtures.mjs'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'

it('waits for the native receiving slot before preselecting a recommended donation', async () => {
  const state = heroExchangeState({ troopsOnly: true })

  state.heroExchange.heroes[0].army.slots.push({
    id: 8,
    name: 'Archer',
    count: 2,
  })

  const recipient = state.heroExchange.heroes[1]

  recipient.army.slots = [{ id: 9, name: 'Griffin', count: 5 }]

  const { command, exchange, panel } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  await player.askAdvice()

  expect(openedAdvice().textContent).toContain(
    'Recommended: add to an empty slot',
  )
  expect(adviceSelection()).toBeNull()

  await closeAdvice()

  expect(command).not.toHaveBeenCalled()

  const ready = structuredClone(state)

  ready.heroExchange.heroes[1].army.slots.push(emptyStack())
  exchange.update(ready)
  await player.askAdvice()
  await player.user.click(adviceSelection())

  expect(openedAdvice()).toBeNull()
  expect(player.confirmation().disabled).toBe(false)
  expect(command).not.toHaveBeenCalled()

  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 1, 6, pikemen(6).id)
})

it('retains the chosen transfer when the receiving hero name arrives', async () => {
  const state = heroExchangeState()

  delete state.heroExchange.heroes[1].name

  const { command, exchange, panel } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  const recipient = () => within(panel).getAllByRole('heading', { level: 3 })[1]

  expect(recipient().textContent).toBe('')

  await player.pick('Lys <Rouge>', 'Hache')
  await player.press(/^, /u)

  expect(player.confirmation().disabled).toBe(false)

  const named = structuredClone(state)

  named.heroExchange.heroes[1].name = 'Orrin'
  exchange.update(named)

  expect(recipient().textContent).toBe('Orrin')
  expect(player.summary()).toContain('Orrin')
  expect(player.confirmation().disabled).toBe(false)
  expect(command).not.toHaveBeenCalled()

  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(92, 0, 3, 3, 30, -1)
})
