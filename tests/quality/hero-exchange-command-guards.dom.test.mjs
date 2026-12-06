import { expect, it } from 'vitest'
import {
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'

function deliverDeferredControl(panel, previousControl) {
  const button = previousControl.cloneNode(false)
  button.disabled = false
  panel.append(button)
  try {
    button.click()
  } finally {
    button.remove()
  }
}

it('ignores a deferred slot selection after the native roster removes that slot', () => {
  const initial = heroExchangeState({ troopsOnly: true })
  initial.heroExchange.heroes[0].army.slots[1] = pikemen(4)
  const { exchange, panel, command, select, slot } = mountExchange(
    initial,
    'en',
  )
  const obsoleteSlot = slot(0, 1)
  expect(obsoleteSlot.disabled).toBe(false)
  const updated = structuredClone(initial)
  updated.heroExchange.heroes[0].army.slots.pop()
  exchange.update(updated)
  expect(slot(0, 1)).toBeNull()

  deliverDeferredControl(panel, obsoleteSlot)
  expect(command).not.toHaveBeenCalled()
  expect(select('.exchange-summary h3')).toBeNull()
})

it('rejects deferred troop actions after the user switches to equipment', () => {
  const initial = heroExchangeState()
  initial.heroExchange.heroes[0].army.slots[1] = pikemen(4)
  const { panel, command, select, click, slot } = mountExchange(initial, 'en')
  click('[data-exchange-tab="troops"]')
  slot(0, 0).click()
  click('[data-exchange-actions]')
  const details = select('[data-exchange-details]')
  const dismiss = select('[data-exchange-dismiss]')
  const advice = select('[data-exchange-advice="0:0"]')
  expect(details.disabled).toBe(false)
  expect(dismiss.disabled).toBe(false)
  expect(advice.disabled).toBe(false)
  click('[data-exchange-tab="equipment"]')

  for (const previousControl of [details, dismiss, advice]) {
    deliverDeferredControl(panel, previousControl)
  }
  expect(command).not.toHaveBeenCalled()
  expect(panel.querySelector('dialog')).toBeNull()
  expect(document.querySelector('.MuiDialog-root [role="dialog"]')).toBeNull()
})

it('does not confirm a deferred transfer after the native destination disappears', () => {
  const initial = heroExchangeState({ troopsOnly: true })
  const { exchange, panel, command, click, select, slot } = mountExchange(
    initial,
    'en',
  )
  slot(0, 0).click()
  slot(1, 0).click()
  const confirm = select('[data-exchange-confirm]')
  expect(confirm.disabled).toBe(false)
  const updated = structuredClone(initial)
  updated.heroExchange.heroes[1].army.slots = []
  exchange.update(updated)

  deliverDeferredControl(panel, confirm)
  expect(command).not.toHaveBeenCalled()
  expect(select('.exchange-summary h3').textContent).toContain('Piquiers')
  click('[data-exchange-reset]')
  expect(select('.exchange-summary h3')).toBeNull()
})

it('does not send an order for a delayed quantity change after clearing the selection', () => {
  const { panel, command, select, click, slot } = mountExchange(
    heroExchangeState({ troopsOnly: true }),
    'en',
  )
  slot(0, 0).click()
  click('[data-exchange-actions]')
  click('[data-exchange-split]')
  const increase = select('[data-exchange-qty-delta="1"]')
  expect(increase.disabled).toBe(false)
  click('[data-exchange-reset]')
  click('[data-exchange-reset]')
  expect(select('[data-exchange-quantity]')).toBeNull()

  deliverDeferredControl(panel, increase)
  expect(command).not.toHaveBeenCalled()
  expect(select('.exchange-summary h3')).toBeNull()
})

it('preserves the current selection when ancillary controls bubble to the exchange', () => {
  const { panel, command, select, slot } = mountExchange(
    heroExchangeState({ troopsOnly: true }),
    'en',
  )
  slot(0, 0).click()
  const ancillaryButton = document.createElement('button')
  ancillaryButton.textContent = 'Help'
  deliverDeferredControl(panel, ancillaryButton)
  expect(command).not.toHaveBeenCalled()
  expect(select('.exchange-summary h3').textContent).toContain('Piquiers')
  expect(slot(0, 0).ariaPressed).toBe('true')
})
