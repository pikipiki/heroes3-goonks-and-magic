import { expect, it } from 'vitest'
import { heroExchangeState, mountExchange } from './hero-exchange-fixtures.mjs'

it('explains a swap with a full garrison without offering to remove its guards', () => {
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
  const { click, command, select, slot } = mountExchange(state, 'en')
  click('[data-exchange-advice="0:0"]')
  const comparison = select('dialog.exchange-advice-dialog')
  expect(comparison.textContent).toContain('Piquiers × 6')
  expect(comparison.querySelector('[data-advice-select]')).toBeNull()
  click('[data-advice-close]')
  comparison.dispatchEvent(new Event('close'))

  slot(0, 0).click()
  for (let index = 0; index < 7; index += 1) {
    expect(slot(1, index).disabled).toBe(true)
  }
  expect(command).not.toHaveBeenCalled()
})

it('shows a comparison for an allied army without choosing its troops', () => {
  const state = heroExchangeState()
  state.heroExchange.heroes[1].owned = false
  const { click, command, select } = mountExchange(state, 'fr')
  click('[data-exchange-tab="troops"]')
  click('[data-exchange-advice="0:0"]')
  const comparison = select('dialog.exchange-advice-dialog')
  expect(comparison.textContent).toContain('Conseillé : fusionner')
  expect(comparison.querySelector('[data-advice-select]')).toBeNull()
  click('[data-advice-close]')
  expect(command).not.toHaveBeenCalled()
})
