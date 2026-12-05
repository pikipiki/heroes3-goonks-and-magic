import { expect, it } from 'vitest'
import { heroExchangeState, mountExchange } from './hero-exchange-fixtures.mjs'

it.each([
  ['fr', 'Conseillé : fusionner', 'Sélectionner cet échange'],
  ['en', 'Recommended: merge', 'Select this swap'],
])(
  'preselects a recommended merge in %s without sending it to the engine',
  (language, heading, preselect) => {
    const { click, command, select, slot } = mountExchange(
      heroExchangeState(),
      language,
    )

    click('[data-exchange-tab="troops"]')
    const advice = select('[data-exchange-advice="0:0"]')
    expect(advice.getAttribute('aria-label')).toContain(heading)
    advice.click()
    const dialog = select('dialog.exchange-advice-dialog')
    const preselectButton = dialog.querySelector('[data-advice-select]')
    expect(preselectButton.textContent).toBe(preselect)
    preselectButton.click()

    expect(select('dialog.exchange-advice-dialog')).toBeNull()
    expect(slot(1, 0).classList.contains('can-receive')).toBe(true)
    expect(select('[data-exchange-confirm]').disabled).toBe(false)
    expect(command).not.toHaveBeenCalled()

    click('[data-exchange-confirm]')
    expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, 1)
  },
)

it('keeps the comparison readable on the opponent’s turn without a selection action', () => {
  const state = { ...heroExchangeState(), turn: false }
  const { click, select, command } = mountExchange(state, 'en')

  click('[data-exchange-tab="troops"]')
  click('[data-exchange-advice="0:0"]')
  const dialog = select('dialog.exchange-advice-dialog')

  expect(dialog.textContent).toContain('Recommended: merge')
  expect(dialog.querySelector('[data-advice-select]')).toBeNull()
  expect(dialog.open).toBe(true)
  dialog.querySelector('[data-advice-close]').click()
  expect(dialog.open).toBe(false)
  expect(command).not.toHaveBeenCalled()
})
