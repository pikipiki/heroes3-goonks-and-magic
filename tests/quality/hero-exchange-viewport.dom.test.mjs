import { within } from 'storybook/test'
import { expect, it } from 'vitest'
import { exchangePlayer } from './exchange-player-fixtures.mjs'
import {
  emptyStack,
  guardedGarrisonExchange,
  heroExchangeState,
  mountExchange,
} from './hero-exchange-fixtures.mjs'

const scrollAreas = (panel) => {
  const heroes = within(panel).getAllByRole('region')
  const grids = heroes.map((hero) => hero.lastElementChild)

  return [heroes[0].parentElement, ...heroes, ...grids]
}

const scrollOffsets = [14, 31, 47, 63, 79]

it('preserves scroll positions, selected destination and focus during an army update', async () => {
  const state = heroExchangeState()
  const { command, exchange, panel } = mountExchange(state, 'fr')
  const player = exchangePlayer(panel)

  await player.army()
  await player.tap(0, 0)
  await player.tap(1, 1)

  expect(player.confirmation().disabled).toBe(false)

  scrollAreas(panel).forEach((area, index) => {
    area.scrollTop = scrollOffsets[index]
  })
  player.stack(1, 1).focus()

  const updated = structuredClone(state)

  updated.heroExchange.heroes[0].army.slots[0].count = 5
  exchange.update(updated)

  expect(document.activeElement).toBe(player.stack(1, 1))
  expect(player.selection()).toBe('Piquiers × 5')
  expect(player.summary()).toContain('Orrin')
  expect(player.confirmation().disabled).toBe(false)
  expect(scrollAreas(panel).map((area) => area.scrollTop)).toEqual(
    scrollOffsets,
  )
  expect(command).not.toHaveBeenCalled()
})

it('reorders a locked garrison internally without donating its creatures', async () => {
  const { command, exchange, panel } = mountExchange(
    guardedGarrisonExchange(),
    'en',
  )
  const player = exchangePlayer(panel)

  await player.tap(0, 0)
  await player.tap(0, 1)

  expect(player.confirmation().disabled).toBe(false)
  expect(command).not.toHaveBeenCalled()

  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 2, 0, 1, 4, 1)

  const updated = guardedGarrisonExchange()

  updated.heroExchange.heroes[0].army.slots.reverse()
  exchange.update(updated)

  expect(player.stack(0, 1).textContent).toContain('Piquiers')
  expect(player.stack(1, 0).textContent).toContain('Archers')
  expect(command).toHaveBeenCalledOnce()
})

it('keeps an empty split amount invalid after the destination army updates', async () => {
  const state = heroExchangeState()
  const { command, exchange, panel } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  await player.army()
  await player.tap(0, 0)
  await player.choose('Split')
  await player.tap(1, 1)

  expect(Number(player.amount().value)).toBeGreaterThan(0)

  await player.user.clear(player.amount())

  expect(player.confirmation().disabled).toBe(true)

  const updated = structuredClone(state)

  updated.heroExchange.heroes[1].army.slots[0].count += 1
  exchange.update(updated)

  expect(player.amount().value).toBe('')
  expect(player.confirmation().disabled).toBe(true)

  await player.confirm()

  expect(command).not.toHaveBeenCalled()

  await player.press('Increase quantity')

  expect(player.amount().value).toBe('1')

  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 1, 1, 1)
  expect(player.amount()).toBeNull()
  expect(player.confirmation().disabled).toBe(true)
})

function fullAlliedArmyState() {
  const state = heroExchangeState()

  state.heroExchange.heroes[0].army.slots[1] = {
    id: 8,
    name: 'Archer',
    count: 2,
  }

  const ally = state.heroExchange.heroes[1]

  ally.owned = false
  ally.army.slots = Array.from({ length: 7 }, (unused, index) => ({
    id: index + 2,
    name: `Allied unit ${index + 1}`,
    count: 3,
  }))

  const vacancy = structuredClone(state)

  vacancy.heroExchange.heroes[1].army.slots[6] = emptyStack()

  return { state, vacancy }
}

it('allows a donation once a full allied army makes room', async () => {
  const { state, vacancy } = fullAlliedArmyState()
  const { command, exchange, panel } = mountExchange(state, 'fr')
  const player = exchangePlayer(panel)

  await player.army()
  await player.tap(0, 0)

  expect(player.stack(1, 0).disabled).toBe(true)
  expect(player.summary()).toContain(
    'Aucun emplacement compatible chez l’autre héros.',
  )
  expect(command).not.toHaveBeenCalled()

  exchange.update(vacancy)

  expect(player.stack(1, 0).disabled).toBe(true)
  expect(player.stack(1, 6).disabled).toBe(false)

  await player.tap(1, 6)

  expect(player.summary()).toContain(
    'Les créatures vont rejoindre l’autre héros.',
  )
  expect(command).not.toHaveBeenCalled()
})

it('donates to an allied army without swapping its units', async () => {
  const { vacancy } = fullAlliedArmyState()
  const { command, exchange, panel } = mountExchange(vacancy, 'fr')
  const player = exchangePlayer(panel)

  await player.army()
  await player.tap(0, 0)
  await player.tap(1, 6)
  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 6, 6, 1)

  const accepted = structuredClone(vacancy)

  accepted.heroExchange.heroes[1].army.slots[6] =
    accepted.heroExchange.heroes[0].army.slots[0]
  accepted.heroExchange.heroes[0].army.slots[0] = emptyStack()
  exchange.update(accepted)

  expect(player.summary()).toContain('Transfert terminé.')
  expect(player.stack(0, 1).textContent).toContain('Archer')
  expect(command).toHaveBeenCalledOnce()
})
