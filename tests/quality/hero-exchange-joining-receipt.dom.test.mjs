import { expect, it, vi } from 'vitest'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'

function joiningExchange() {
  const state = heroExchangeState({ joining: true, troopsOnly: true })
  state.heroExchange.heroes[0].army.needsLastStack = false
  return { state, menu: mountExchange(state, 'en') }
}

async function cancelConfirmation() {
  const prompt = document.querySelector('.MuiDialog-root [role="dialog"]')
  const response = [...prompt.querySelectorAll('button')].find(
    (button) => button.textContent === 'Cancel',
  )
  expect(response).toBeDefined()
  response.click()
  await vi.advanceTimersByTimeAsync(500)
}

it('requires explicit confirmation to leave waiting troops behind when the transfer was never received', async () => {
  const { menu } = joiningExchange()
  menu.slot(0, 0).click()
  menu.slot(1, 0).click()
  menu.click('[data-exchange-confirm]')

  await vi.advanceTimersByTimeAsync(8000)
  expect(menu.select('.exchange-summary').textContent).toContain(
    'Transfer not confirmed.',
  )
  menu.click('[data-exchange-reset]')
  expect(menu.select('[data-exchange-commit-joined]')).toBeNull()
  expect(menu.select('[data-exchange-skip]').disabled).toBe(false)
  expect(menu.slot(0, 0).textContent).toContain('Piquiers')
  expect(menu.command).toHaveBeenCalledTimes(1)

  menu.click('[data-exchange-skip]')
  await cancelConfirmation()
  expect(menu.command).toHaveBeenCalledTimes(1)
})

it('keeps waiting troops unconfirmed after rearranging the receiving army', () => {
  const { state, menu } = joiningExchange()
  menu.slot(1, 0).click()
  menu.slot(1, 1).click()
  menu.click('[data-exchange-confirm]')
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(
    94,
    3,
    0,
    1,
    2,
    pikemen(2).id,
  )

  const next = structuredClone(state)
  next.heroExchange.heroes[1].army.slots = [emptyStack(), pikemen(2)]
  menu.exchange.update(next)
  expect(menu.slot(0, 0).textContent).toContain('Piquiers')
  expect(menu.slot(1, 1).textContent).toContain('Piquiers')
  expect(menu.select('[data-exchange-commit-joined]')).toBeNull()
  expect(menu.select('[data-exchange-skip]').disabled).toBe(false)
})
