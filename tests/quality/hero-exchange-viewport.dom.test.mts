import { required } from '../../src/browser/required-value.mts'
import { within } from 'storybook/test'
import { expect, it } from 'vitest'
import { exchangePlayer } from './exchange-player-fixtures.mts'
import {
  emptyStack,
  guardedGarrisonExchange,
  heroExchangeState,
  mountExchange,
} from './hero-exchange-fixtures.mts'

const scrollAreas = (panel: HTMLElement | null): Element[] => {
  if (panel === null) {
    throw new Error('Missing panel')
  }

  const heroes = within(panel).getAllByRole('region')
  const grids = heroes.map((hero) =>
    required(hero.lastElementChild, 'hero grid'),
  )

  return [
    required(required(heroes[0], 'hero').parentElement, 'hero list'),
    ...heroes,
    ...grids,
  ]
}

const scrollOffsets = [14, 31, 47, 63, 79]

it('preserves scroll positions, selected destination and focus during an army update', async () => {
  const state = heroExchangeState()
  const { command, exchange, panel } = mountExchange(state, 'fr')
  const player = exchangePlayer(panel)

  await player.army()
  await player.tap(0, 0)
  await player.tap(1, 1)

  const initialConfirmation = required(
    player.confirmation(),
    'exchange control',
  )

  expect(initialConfirmation.disabled).toBe(false)

  scrollAreas(panel).forEach((area, index) => {
    area.scrollTop = required(scrollOffsets[index], 'scroll offset')
  })
  required(player.stack(1, 1), 'stack').focus()

  const updated = structuredClone(state)

  if (updated.heroExchange.heroes[0].army.slots[0] === undefined) {
    throw new Error('Missing stack')
  }

  updated.heroExchange.heroes[0].army.slots[0].count = 5
  exchange.update(updated)

  expect(document.activeElement).toBe(player.stack(1, 1))
  expect(player.selection()).toBe('Piquiers × 5')
  expect(player.summary()).toContain('Orrin')

  const updatedConfirmation = required(
    player.confirmation(),
    'exchange control',
  )

  expect(updatedConfirmation.disabled).toBe(false)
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

  const reorderConfirmation = required(
    player.confirmation(),
    'exchange control',
  )

  expect(reorderConfirmation.disabled).toBe(false)
  expect(command).not.toHaveBeenCalled()

  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 2, 0, 1, 4, 1)

  const updated = guardedGarrisonExchange()

  updated.heroExchange.heroes[0].army.slots.reverse()
  exchange.update(updated)

  const pikemen = required(player.stack(0, 1), 'exchange control')

  expect(pikemen.textContent).toContain('Piquiers')

  const archers = required(player.stack(1, 0), 'exchange control')

  expect(archers.textContent).toContain('Archers')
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

  const initialAmount = required(player.amount(), 'exchange control')

  expect(Number(initialAmount.value)).toBeGreaterThan(0)

  await player.user.clear(required(player.amount(), 'amount'))

  const emptyConfirmation = required(player.confirmation(), 'exchange control')

  expect(emptyConfirmation.disabled).toBe(true)

  const updated = structuredClone(state)

  if (updated.heroExchange.heroes[1].army.slots[0] === undefined) {
    throw new Error('Missing stack')
  }

  if (updated.heroExchange.heroes[1].army.slots[0].count === undefined) {
    throw new Error('Missing stack size')
  }

  updated.heroExchange.heroes[1].army.slots[0].count += 1
  exchange.update(updated)

  const emptyAmount = required(player.amount(), 'exchange control')

  expect(emptyAmount.value).toBe('')

  const invalidConfirmation = required(
    player.confirmation(),
    'exchange control',
  )

  expect(invalidConfirmation.disabled).toBe(true)

  await player.confirm()

  expect(command).not.toHaveBeenCalled()

  await player.press('Increase quantity')

  const increasedAmount = required(player.amount(), 'exchange control')

  expect(increasedAmount.value).toBe('1')

  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 1, 1, 1)
  expect(player.amount()).toBeNull()

  const finalConfirmation = required(player.confirmation(), 'exchange control')

  expect(finalConfirmation.disabled).toBe(true)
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

  const occupiedStack = required(player.stack(1, 0), 'exchange control')

  expect(occupiedStack.disabled).toBe(true)
  expect(player.summary()).toContain(
    'Aucun emplacement compatible chez l’autre héros.',
  )
  expect(command).not.toHaveBeenCalled()

  exchange.update(vacancy)

  const alliedStack = required(player.stack(1, 0), 'exchange control')

  expect(alliedStack.disabled).toBe(true)

  const vacantStack = required(player.stack(1, 6), 'exchange control')

  expect(vacantStack.disabled).toBe(false)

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

  accepted.heroExchange.heroes[1].army.slots[6] = required(
    accepted.heroExchange.heroes[0].army.slots[0],
    'donated stack',
  )
  accepted.heroExchange.heroes[0].army.slots[0] = emptyStack()
  exchange.update(accepted)

  expect(player.summary()).toContain('Transfert terminé.')

  const remainingStack = required(player.stack(0, 1), 'exchange control')

  expect(remainingStack.textContent).toContain('Archer')
  expect(command).toHaveBeenCalledOnce()
})
