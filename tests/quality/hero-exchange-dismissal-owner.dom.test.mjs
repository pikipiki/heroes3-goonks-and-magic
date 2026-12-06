import { expect, it, vi } from 'vitest'
import {
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'

it('requires a new dismissal confirmation after the army owner changes', async () => {
  const initial = heroExchangeState({ troopsOnly: true })
  initial.heroExchange.heroes[0].army.slots[1] = pikemen(2)
  const { exchange, command, select, click, slot } = mountExchange(
    initial,
    'en',
  )

  function openDismissal() {
    click('[data-exchange-actions]')
    select('.exchange-actions-menu [data-exchange-dismiss]').click()
    return document.querySelector('.MuiDialog-root [role="dialog"]')
  }

  async function confirmDismissal(dialog) {
    const confirm = [...dialog.querySelectorAll('button')].find(
      (button) => button.textContent.trim() === 'Dismiss',
    )
    confirm.click()
    await vi.advanceTimersByTimeAsync(500)
  }

  slot(0, 0).click()
  const originalConfirmation = openDismissal()
  const received = structuredClone(initial)
  const replacementArmy = received.heroExchange.heroes[0]
  replacementArmy.id = 42
  exchange.update(received)

  await confirmDismissal(originalConfirmation)
  expect(command).not.toHaveBeenCalled()
  expect(select('.exchange-summary h3').textContent).toBe('Piquiers × 6')

  await confirmDismissal(openDismissal())
  expect(command).toHaveBeenCalledExactlyOnceWith(113, 42, 0, pikemen(6).id, 6)
})
