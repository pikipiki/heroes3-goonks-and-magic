import { expect, it, vi } from 'vitest'
import {
  adviceSelection,
  closeAdvice,
  exchangePlayer,
  openedAdvice,
} from './exchange-player-fixtures.mts'
import { heroExchangeState, mountExchange } from './hero-exchange-fixtures.mts'

const adviceMode = vi.hoisted(() => ({ value: 'ready' }))

vi.mock('../../web/creature-exchange-advisor.mjs', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('../../src/browser/creature-exchange-advisor.mts')
    >()

  return {
    ...actual,
    adviseCreatureExchange(
      ...argumentsList: Parameters<typeof actual.adviseCreatureExchange>
    ) {
      if (adviceMode.value === 'unavailable') return null

      const result = actual.adviseCreatureExchange(...argumentsList)

      return adviceMode.value === 'information' && result
        ? { ...result, targetSlot: null }
        : result
    },
  }
})

it('keeps manual transfers available when a recommendation becomes unavailable', async (): Promise<void> => {
  adviceMode.value = 'unavailable'

  const state = heroExchangeState({ troopsOnly: true })
  const { command, exchange, panel } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  expect(player.adviceButton()).toBeNull()

  const availableStack = player.stack(0, 0)

  if (availableStack === undefined) {
    throw new Error('Missing fixture exchange stack')
  }

  expect(availableStack.disabled).toBe(false)

  adviceMode.value = 'ready'

  const ready = structuredClone(state)

  if (ready.heroExchange.heroes[0].army.slots[0] === undefined) {
    throw new Error('Missing fixture troop count')
  }

  ready.heroExchange.heroes[0].army.slots[0].count = 8
  exchange.update(ready)

  expect(player.adviceButton()).not.toBeNull()

  adviceMode.value = 'unavailable'
  await player.askAdvice()

  expect(openedAdvice()).toBeNull()
  expect(command).not.toHaveBeenCalled()

  await player.tap(0, 0)
  await player.tap(1, 0)
  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 7, 1)
})

it('shows comparison information when the advisor has no destination to preselect', async (): Promise<void> => {
  adviceMode.value = 'information'

  const state = heroExchangeState({ troopsOnly: true })
  const { command, panel } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  await player.askAdvice()

  const prompt = openedAdvice()

  if (prompt === null) {
    throw new Error('Missing fixture exchange prompt')
  }

  expect(prompt.textContent).toContain('Piquiers × 6')
  expect(adviceSelection()).toBeNull()

  await closeAdvice()

  expect(command).not.toHaveBeenCalled()
})
