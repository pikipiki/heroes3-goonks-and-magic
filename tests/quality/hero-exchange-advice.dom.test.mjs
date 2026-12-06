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
  dialog.dispatchEvent(new Event('close'))
  expect(dialog.isConnected).toBe(false)
  expect(command).not.toHaveBeenCalled()
})

it('reopens advice with the current number of troops after a native receipt', () => {
  const state = heroExchangeState()
  const { click, command, exchange, select } = mountExchange(state, 'en')
  click('[data-exchange-tab="troops"]')
  click('[data-exchange-advice="0:0"]')
  const preselect = select('[data-advice-select]')
  const updated = structuredClone(state)
  updated.heroExchange.heroes[0].army.slots[0].count = 3
  exchange.update(updated)

  expect(preselect.isConnected).toBe(false)
  expect(select('dialog.exchange-advice-dialog')).toBeNull()
  expect(command).not.toHaveBeenCalled()
  click('[data-exchange-advice="0:0"]')
  const refreshed = select('dialog.exchange-advice-dialog')
  expect(refreshed.textContent).toContain('Piquiers × 3')
  refreshed.querySelector('[data-advice-select]').click()
  expect(select('.exchange-summary h3').textContent).toBe('Piquiers × 3')
  expect(select('[data-exchange-confirm]').disabled).toBe(false)
  expect(command).not.toHaveBeenCalled()

  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 2, 1)
})

it.each([
  ['fr', 'Conseillé : fusionner'],
  ['en', 'Recommended: merge'],
])(
  'only offers a preselection in %s when there are troops to transfer',
  (language, heading) => {
    const state = heroExchangeState()
    state.heroExchange.heroes[0].army.slots[0].count = 1
    const { click, command, exchange, select } = mountExchange(state, language)
    click('[data-exchange-tab="troops"]')
    click('[data-exchange-advice="0:0"]')
    const advice = select('dialog.exchange-advice-dialog')
    expect(advice.textContent).toContain(heading)
    expect(advice.querySelector('[data-advice-select]')).toBeNull()
    click('[data-advice-close]')
    expect(command).not.toHaveBeenCalled()

    const receipt = structuredClone(state)
    receipt.heroExchange.heroes[0].army.slots[0].count = 2
    exchange.update(receipt)
    click('[data-exchange-advice="0:0"]')
    click('[data-advice-select]')
    expect(command).not.toHaveBeenCalled()
    click('[data-exchange-confirm]')
    expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 1, 1)
  },
)

it.each([
  [
    'native exchange',
    { mode: 'hero-exchange', turn: false, classicOnly: true },
  ],
  ['map', { mode: 'map', turn: true }],
])(
  'unmounts open advice when the bridge switches to %s',
  (transition, receipt) => {
    const state = heroExchangeState()
    const { click, command, exchange, select } = mountExchange(state, 'en')
    click('[data-exchange-tab="troops"]')
    click('[data-exchange-advice="0:0"]')
    const dialog = select('dialog.exchange-advice-dialog')
    expect(dialog.open).toBe(true)
    const next = {
      ...receipt,
      heroExchange: { ...state.heroExchange, classicOnly: receipt.classicOnly },
    }
    exchange.update(next)
    expect(select('dialog.exchange-advice-dialog')).toBeNull()
    expect(dialog.isConnected).toBe(false)
    dialog.querySelector('[data-advice-select]').click()
    expect(select('.exchange-summary h3')).toBeNull()
    expect(command).not.toHaveBeenCalled()

    exchange.update(state)
    exchange.showMobile()
    click('[data-exchange-tab="troops"]')
    click('[data-exchange-advice="0:0"]')
    const reopened = select('dialog.exchange-advice-dialog')
    expect(reopened).not.toBe(dialog)
    expect(reopened.open).toBe(true)
    dialog.dispatchEvent(new Event('close'))
    expect(select('dialog.exchange-advice-dialog')).toBe(reopened)
    exchange.update(next)
    expect(reopened.isConnected).toBe(false)
    expect(command).not.toHaveBeenCalled()
  },
)

it('keeps advice readable during a transfer and restores selection on receipt', () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { click, command, exchange, select, slot } = mountExchange(state, 'en')
  slot(0, 0).click()
  slot(1, 0).click()
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, 1)

  click('[data-exchange-advice="0:0"]')
  const pending = select('dialog.exchange-advice-dialog')
  expect(pending.textContent).toContain('Recommended: merge')
  expect(pending.querySelector('[data-advice-select]')).toBeNull()
  click('[data-advice-close]')
  expect(command).toHaveBeenCalledTimes(1)

  const receipt = structuredClone(state)
  const [sender, recipient] = receipt.heroExchange.heroes
  sender.army.slots[0].count = 1
  recipient.army.slots[0].count = 7
  exchange.update(receipt)
  expect(pending.isConnected).toBe(false)
  expect(select('.exchange-summary').textContent).toContain(
    'Transfer complete.',
  )
  sender.army.slots[0].count = 2
  exchange.update(receipt)
  click('[data-exchange-advice="0:0"]')
  const refreshed = select('dialog.exchange-advice-dialog')
  expect(refreshed.querySelector('[data-advice-select]').disabled).toBe(false)
  expect(command).toHaveBeenCalledTimes(1)
})
