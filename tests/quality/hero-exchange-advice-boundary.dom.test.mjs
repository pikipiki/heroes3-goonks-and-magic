import { expect, it, vi } from 'vitest'
import {
  adviceSelection,
  closeAdvice,
  exchangePlayer,
  openedAdvice,
} from './exchange-player-fixtures.mjs'
import { heroExchangeState, mountExchange } from './hero-exchange-fixtures.mjs'

const adviceMode = vi.hoisted(() => ({ value: 'ready' }))

vi.mock('../../web/creature-exchange-advisor.mjs', async (importOriginal) => {
  const actual = await importOriginal()

  return {
    ...actual,
    adviseCreatureExchange(...argumentsList) {
      if (adviceMode.value === 'unavailable') return null

      const result = actual.adviseCreatureExchange(...argumentsList)

      return adviceMode.value === 'information' && result
        ? { ...result, targetSlot: null }
        : result
    },
  }
})

it('keeps manual transfers available when a recommendation becomes unavailable', async () => {
  adviceMode.value = 'unavailable'

  const state = heroExchangeState({ troopsOnly: true })
  const { command, exchange, panel } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  expect(player.adviceButton()).toBeNull()
  expect(player.stack(0, 0).disabled).toBe(false)

  adviceMode.value = 'ready'

  const ready = structuredClone(state)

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

it('shows comparison information when the advisor has no destination to preselect', async () => {
  adviceMode.value = 'information'

  const state = heroExchangeState({ troopsOnly: true })
  const { command, panel } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  await player.askAdvice()

  const prompt = openedAdvice()

  expect(prompt.textContent).toContain('Piquiers × 6')
  expect(adviceSelection()).toBeNull()

  await closeAdvice()

  expect(command).not.toHaveBeenCalled()
})
