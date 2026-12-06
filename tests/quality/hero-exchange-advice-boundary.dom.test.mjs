import { expect, it, vi } from 'vitest'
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

it('keeps manual transfers available when a recommendation becomes unavailable', () => {
  adviceMode.value = 'unavailable'
  const state = heroExchangeState({ troopsOnly: true })
  const { click, command, exchange, select, slot } = mountExchange(state, 'en')
  const action = '[data-exchange-advice="0:0"]'
  const prompt = 'dialog.exchange-advice-dialog'
  expect(select(action)).toBeNull()
  expect(slot(0, 0).disabled).toBe(false)

  adviceMode.value = 'ready'
  const ready = structuredClone(state)
  ready.heroExchange.heroes[0].army.slots[0].count = 8
  exchange.update(ready)
  expect(select(action)).not.toBeNull()
  adviceMode.value = 'unavailable'
  click(action)
  expect(select(prompt)).toBeNull()
  expect(command).not.toHaveBeenCalled()

  slot(0, 0).click()
  slot(1, 0).click()
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 7, 1)
})

it('shows comparison information when the advisor has no destination to preselect', () => {
  adviceMode.value = 'information'
  const state = heroExchangeState({ troopsOnly: true })
  const { click, command, select } = mountExchange(state, 'en')
  click('[data-exchange-advice="0:0"]')
  const prompt = select('dialog.exchange-advice-dialog')
  expect(prompt.textContent).toContain('Piquiers × 6')
  expect(prompt.querySelector('[data-advice-select]')).toBeNull()
  click('[data-advice-close]')
  expect(command).not.toHaveBeenCalled()
})
