import { expect, it } from 'vitest'
import { heroExchangeState, pikemen } from './hero-exchange-fixtures.mts'
import { otherDialogs, playExchange } from './hero-exchange-player-fixtures.mts'

import { required } from '../../src/browser/required-value.mts'

function deliverDeferredControl(
  panel: HTMLElement | null,
  previousControl: HTMLButtonElement,
): void {
  if (panel === null) {
    throw new Error('Missing exchange panel')
  }

  const button = previousControl.cloneNode(false)

  if (!(button instanceof HTMLButtonElement)) {
    throw new Error('Missing button')
  }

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

  const { slot, selection, command, exchange, panel } = playExchange(
    initial,
    'en',
  )
  const obsoleteSlot = slot(0, 1)

  if (!(obsoleteSlot instanceof HTMLButtonElement)) {
    throw new Error('Missing obsoleteSlot')
  }

  expect(obsoleteSlot.disabled).toBe(false)

  const updated = structuredClone(initial)

  updated.heroExchange.heroes[0].army.slots.pop()
  exchange.update(updated)

  expect(slot(0, 1)).toBeUndefined()

  deliverDeferredControl(panel, obsoleteSlot)

  expect(command).not.toHaveBeenCalled()
  expect(selection()).toBeNull()
})

it('rejects deferred troop actions after the user switches to equipment', async () => {
  const initial = heroExchangeState()

  initial.heroExchange.heroes[0].army.slots[1] = pikemen(4)

  const { button, action, press, pick, openTab, command, panel, user } =
    playExchange(initial, 'en')

  await openTab('troops')
  await pick(0, 0)

  const advice = button('advice')

  await press('actions')

  const details = action('details')
  const dismiss = action('dismiss')

  if (!(details instanceof HTMLButtonElement)) {
    throw new Error('Missing details')
  }

  if (!(dismiss instanceof HTMLButtonElement)) {
    throw new Error('Missing dismiss')
  }

  if (!(advice instanceof HTMLButtonElement)) {
    throw new Error('Missing advice')
  }

  expect(details.disabled).toBe(false)
  expect(dismiss.disabled).toBe(false)
  expect(advice.disabled).toBe(false)

  await user.keyboard('{Escape}')
  await openTab('equipment')

  for (const previousControl of [details, dismiss, advice]) {
    deliverDeferredControl(panel, previousControl)
  }

  expect(command).not.toHaveBeenCalled()
  expect(otherDialogs(panel)).toEqual([])
})

it('does not confirm a deferred transfer after the native destination disappears', async () => {
  const initial = heroExchangeState({ troopsOnly: true })
  const { button, press, pick, selection, command, exchange, panel } =
    playExchange(initial, 'en')

  await pick(0, 0)
  await pick(1, 0)

  const confirm = button('confirm')

  if (!(confirm instanceof HTMLButtonElement)) {
    throw new Error('Missing confirm')
  }

  expect(confirm.disabled).toBe(false)

  const updated = structuredClone(initial)

  updated.heroExchange.heroes[1].army.slots = []
  exchange.update(updated)

  deliverDeferredControl(panel, confirm)

  expect(command).not.toHaveBeenCalled()

  const retainedSelection = selection()

  if (retainedSelection === null) {
    throw new Error('Missing retainedSelection')
  }

  expect(retainedSelection.textContent).toContain('Piquiers')

  await press('reset')

  expect(selection()).toBeNull()
})

it('does not send an order for a delayed quantity change after clearing the selection', async () => {
  const { button, press, pick, act, quantity, selection, command, panel } =
    playExchange(heroExchangeState({ troopsOnly: true }), 'en')

  await pick(0, 0)
  await act('split')

  const increase = button('more')

  if (!(increase instanceof HTMLButtonElement)) {
    throw new Error('Missing increase')
  }

  expect(increase.disabled).toBe(false)

  await press('reset')
  await press('reset')

  expect(quantity()).toBeNull()

  deliverDeferredControl(panel, increase)

  expect(command).not.toHaveBeenCalled()
  expect(selection()).toBeNull()
})

it('preserves the current selection when ancillary controls bubble to the exchange', async () => {
  const { slot, pick, selection, command, panel } = playExchange(
    heroExchangeState({ troopsOnly: true }),
    'en',
  )

  await pick(0, 0)

  const ancillaryButton = document.createElement('button')

  ancillaryButton.textContent = 'Help'
  deliverDeferredControl(panel, ancillaryButton)

  expect(command).not.toHaveBeenCalled()

  const currentSelection = selection()

  if (currentSelection === null) {
    throw new Error('Missing currentSelection')
  }

  expect(currentSelection.textContent).toContain('Piquiers')

  const selectedSlot = slot(0, 0)

  if (selectedSlot === undefined) {
    throw new Error('Missing selectedSlot')
  }

  expect(selectedSlot.ariaPressed).toBe('true')
})

it.each(['0', '99'])(
  'refuses a deferred transfer of %s creatures',
  async (amount) => {
    const { button, pick, act, quantity, command, panel, user } = playExchange(
      heroExchangeState({ troopsOnly: true }),
      'en',
    )

    await pick(0, 0)
    await act('split')
    await pick(0, 1)

    const confirm = button('confirm')

    if (!(confirm instanceof HTMLButtonElement)) {
      throw new Error('Missing confirm')
    }

    expect(confirm.disabled).toBe(false)

    await user.clear(required(quantity(), 'quantity input'))
    await user.type(required(quantity(), 'quantity input'), amount)

    expect(confirm.disabled).toBe(true)

    deliverDeferredControl(panel, confirm)

    expect(command).not.toHaveBeenCalled()
  },
)

it('leaves an exchange reserved for the classic screen unopened', () => {
  const { exchange, panel, root } = playExchange(
    heroExchangeState({ classicOnly: true }),
    'en',
  )

  expect(panel).toBeNull()
  expect(root.dataset.exchangeView).toBe('classic')

  exchange.showMobile()

  expect(exchange.classic).toBe(true)
})
