import { expect, it } from 'vitest'
import { announceDialogClosed } from './browser-signal-fixtures.mts'
import {
  adviceSelection,
  closeAdvice,
  exchangePlayer,
  openedAdvice,
} from './exchange-player-fixtures.mts'
import { heroExchangeState, mountExchange } from './hero-exchange-fixtures.mts'

it('explains a swap with a full garrison without offering to remove its guards', async (): Promise<void> => {
  const state = heroExchangeState({ troopsOnly: true, garrison: true })
  const garrison = state.heroExchange.heroes[1]

  garrison.withdrawAllowed = false

  const guardNames = [
    'Archer',
    'Griffin',
    'Swordsman',
    'Monk',
    'Cavalier',
    'Angel',
    'Peasant',
  ]

  garrison.army.slots = guardNames.map((name, index) => ({
    id: 8 + index,
    name,
    count: index + 2,
  }))

  const { command, panel } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  await player.askAdvice()

  const comparison = openedAdvice()

  if (comparison === null) {
    throw new Error('Missing fixture exchange comparison')
  }

  expect(comparison.textContent).toContain('Piquiers × 6')
  expect(adviceSelection()).toBeNull()

  await closeAdvice()
  announceDialogClosed(comparison)

  await player.tap(0, 0)

  for (let index = 0; index < 7; index += 1) {
    const guardStack = player.stack(1, index)

    if (guardStack === undefined) {
      throw new Error('Missing fixture garrison stack')
    }

    expect(guardStack.disabled).toBe(true)
  }

  expect(command).not.toHaveBeenCalled()
})

it('shows a comparison for an allied army without choosing its troops', async (): Promise<void> => {
  const state = heroExchangeState()

  state.heroExchange.heroes[1].owned = false

  const { command, panel } = mountExchange(state, 'fr')
  const player = exchangePlayer(panel)

  await player.army()
  await player.askAdvice()

  const comparison = openedAdvice()

  if (comparison === null) {
    throw new Error('Missing fixture exchange comparison')
  }

  expect(comparison.textContent).toContain('Conseillé : fusionner')
  expect(adviceSelection()).toBeNull()

  await closeAdvice()

  expect(command).not.toHaveBeenCalled()
})
