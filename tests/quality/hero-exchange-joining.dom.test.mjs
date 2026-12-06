import { expect, it, vi } from 'vitest'
import { pikeman } from './creature-presentation-fixtures.mjs'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'

function joiningExchange(language = 'fr') {
  const state = heroExchangeState({ joining: true, troopsOnly: true })
  state.heroExchange.heroes[0].army.needsLastStack = false
  const menu = mountExchange(state, language)
  return { state, menu }
}

async function respondToConfirmation(label) {
  const prompt = document.querySelector('.MuiDialog-root [role="dialog"]')
  const response = [...prompt.querySelectorAll('button')].find(
    (button) => button.textContent === label,
  )
  expect(response).toBeDefined()
  response.click()
  await vi.advanceTimersByTimeAsync(500)
}

it('allows inspection of a waiting stack and asks before leaving it behind', () => {
  const { menu } = joiningExchange()
  menu.slot(0, 0).click()
  menu.click('[data-exchange-details]')
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(41, 21, 0)
  menu.click('[data-exchange-close]')
  expect(menu.select('[data-exchange-close]')).toBeNull()
  expect(menu.select('.exchange-summary').textContent).toContain('Piquiers × 6')
  expect(document.activeElement).toBe(
    menu.select('[data-exchange-cancel-finish]'),
  )
  menu.click('[data-exchange-cancel-finish]')
  expect(menu.command).toHaveBeenCalledTimes(1)
  expect(menu.select('[data-exchange-close]').disabled).toBe(false)
  menu.click('[data-exchange-close]')
  menu.click('[data-exchange-commit-finish]')
  expect(menu.command).toHaveBeenLastCalledWith(1)
})

it('allows retrying a hero exchange close after the engine fails to answer', () => {
  const state = heroExchangeState()
  const { click, command, exchange, panel, select } = mountExchange(state, 'fr')
  const closeSelector = '[data-exchange-close]'

  click(closeSelector)
  vi.advanceTimersByTime(3999)
  expect(select(closeSelector).disabled).toBe(true)
  click(closeSelector)
  expect(command).toHaveBeenCalledExactlyOnceWith(93)

  vi.advanceTimersByTime(1)
  expect(select(closeSelector).disabled).toBe(false)
  click(closeSelector)
  expect(command.mock.calls).toEqual([[93], [93]])
  exchange.update({ mode: 'map' })
  vi.advanceTimersByTime(4000)
  expect(panel.hidden).toBe(true)
  exchange.update(state)
  expect(select(closeSelector).disabled).toBe(false)
})

it('confirms an English troop merge between two heroes and waits for the updated armies', () => {
  const state = heroExchangeState()
  const { click, command, exchange, select, slot } = mountExchange(state, 'en')
  click('[data-exchange-tab="troops"]')
  slot(0, 0).click()
  click('[data-exchange-actions]')
  click('[data-exchange-split]')
  slot(1, 0).click()
  const quantity = select('[data-exchange-quantity]')
  quantity.value = '3'
  quantity.dispatchEvent(new Event('input', { bubbles: true }))

  expect(select('.exchange-summary').textContent).toContain(
    'The creatures will join the other hero.',
  )
  expect(command).not.toHaveBeenCalled()
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 3, pikeman.id)
  expect(select('[data-exchange-close]').disabled).toBe(true)

  const [sender, recipient] = state.heroExchange.heroes
  sender.army.slots[0] = pikemen(3)
  recipient.army.slots[0] = pikemen(5)
  exchange.update(state)
  expect(select('[data-exchange-close]').disabled).toBe(false)
  expect(command).toHaveBeenCalledOnce()
})

it.each([
  ['fr', 'Piquiers va rejoindre'],
  ['en', 'Piquiers will join'],
])(
  'shows the arriving stack after transfer in %s and lets the player close',
  (language, joinedLabel) => {
    const { menu, state } = joiningExchange(language)
    menu.slot(0, 0).click()
    menu.slot(1, 0).click()
    menu.click('[data-exchange-confirm]')
    expect(menu.command).toHaveBeenCalledExactlyOnceWith(
      94,
      0,
      0,
      0,
      6,
      pikeman.id,
    )
    const [waiting, recipient] = state.heroExchange.heroes
    waiting.army.slots[0] = emptyStack()
    recipient.army.slots[0] = pikemen(7)
    menu.exchange.update(state)
    expect(menu.select('.exchange-joining-done').textContent).toContain(
      joinedLabel,
    )
    expect(menu.select('[data-exchange-close]').disabled).toBe(true)

    recipient.army.slots[0] = pikemen(8)
    menu.exchange.update(state)
    menu.click('[data-exchange-close]')
    expect(menu.command).toHaveBeenLastCalledWith(1)
  },
)

it.each([
  ['fr', 'Les deux troupes vont être échangées.', 'Échange effectué.'],
  ['en', 'Both units will swap places.', 'Swap done.'],
])(
  'confirms an exchange with creatures remaining in %s',
  (language, swapMessage, finishMessage) => {
    const { menu, state } = joiningExchange(language)
    const archer = { ...pikeman, id: 8, name: 'Archer', count: 2 }
    const [waiting, recipient] = state.heroExchange.heroes
    recipient.army.slots[0] = archer
    menu.exchange.update(state)
    menu.slot(0, 0).click()
    menu.slot(1, 0).click()
    expect(menu.select('.exchange-summary').textContent).toContain(swapMessage)
    menu.click('[data-exchange-confirm]')
    expect(menu.command).toHaveBeenCalledExactlyOnceWith(
      94,
      0,
      0,
      0,
      6,
      pikeman.id,
    )
    waiting.army.slots[0] = archer
    recipient.army.slots[0] = pikemen(6)
    menu.exchange.update(state)
    expect(menu.select('[data-exchange-skip]')).toBeNull()
    expect(menu.slot(0, 0).textContent).toContain('Archer')
    menu.slot(0, 0).click()
    menu.slot(0, 0).click()
    expect(menu.select('.exchange-summary').textContent).toContain(
      finishMessage,
    )
    menu.click('[data-exchange-commit-joined]')
    menu.click('[data-exchange-commit-joined]')
    expect(menu.command).toHaveBeenCalledTimes(2)
    expect(menu.command).toHaveBeenNthCalledWith(2, 1)
  },
)

it('preselects the recommended slot and still requires explicit confirmation', () => {
  const { menu } = joiningExchange()
  menu.click('[data-exchange-advice="0:0"]')
  expect(menu.select('.exchange-advice-dialog').open).toBe(true)
  expect(menu.select('.exchange-advice-dialog__title').textContent).toContain(
    'Piquiers × 6',
  )
  menu.click('[data-advice-select]')
  expect(menu.command).not.toHaveBeenCalled()
  expect(menu.select('[data-exchange-confirm]').disabled).toBe(false)
  menu.click('[data-exchange-confirm]')
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(
    94,
    0,
    0,
    0,
    6,
    pikeman.id,
  )
})

it('keeps the only creature when advice suggests placing it in an empty slot', () => {
  const state = heroExchangeState({ troopsOnly: true })
  const [donor, recipient] = state.heroExchange.heroes
  donor.army.slots = [pikemen(1), emptyStack()]
  recipient.army.slots = [emptyStack()]
  const menu = mountExchange(state)

  menu.click('[data-exchange-advice="0:0"]')
  const advice = menu.select('[data-advice-select]')
  expect(advice).not.toBeNull()
  advice.click()
  expect(menu.select('[data-exchange-confirm]')).toBeNull()
  expect(menu.slot(0, 0).textContent).toContain('Piquiers')
  expect(menu.command).not.toHaveBeenCalled()
})

it('rejects invalid quantities and transfers only a valid split', () => {
  const state = heroExchangeState()
  const menu = mountExchange(state)
  menu.click('[data-exchange-tab="troops"]')
  menu.slot(0, 0).click()
  menu.click('[data-exchange-actions]')
  menu.click('[data-exchange-split]')
  menu.slot(1, 0).click()
  const quantity = menu.select('[data-exchange-quantity]')
  expect(quantity.max).toBe('5')
  quantity.value = '6'
  quantity.dispatchEvent(new Event('input', { bubbles: true }))
  expect(menu.select('[data-exchange-confirm]').disabled).toBe(true)
  quantity.value = '3'
  quantity.dispatchEvent(new Event('input', { bubbles: true }))
  menu.click('[data-exchange-qty-delta="1"]')
  expect(menu.select('[data-exchange-quantity]').value).toBe('4')
  menu.click('[data-exchange-confirm]')
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(
    94,
    0,
    0,
    0,
    4,
    pikeman.id,
  )
})

it('allows retrying the close action if the native garrison reply is delayed', async () => {
  const state = heroExchangeState({ troopsOnly: true, garrison: true })
  const menu = mountExchange(state)
  menu.click('[data-exchange-close]')
  expect(menu.select('[data-exchange-close]').disabled).toBe(true)
  await vi.advanceTimersByTimeAsync(4000)
  expect(menu.select('[data-exchange-close]').disabled).toBe(false)
  menu.click('[data-exchange-close]')
  expect(menu.command.mock.calls).toEqual([[1], [1]])
})

it('keeps waiting creatures on cancellation and explicitly confirms skipping them', async () => {
  const { menu } = joiningExchange()
  menu.click('[data-exchange-skip]')
  await respondToConfirmation('Annuler')
  expect(menu.command).not.toHaveBeenCalled()
  expect(menu.slot(0, 0).disabled).toBe(false)
  menu.click('[data-exchange-skip]')
  await respondToConfirmation('Ne rien transférer')
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(1)
  expect(menu.slot(0, 0).disabled).toBe(true)
})

it('waits for native confirmation of a dismissed stack and protects the last one', async () => {
  const state = heroExchangeState({ troopsOnly: true, garrison: true })
  state.heroExchange.heroes[0].army.slots[1] = {
    ...pikeman,
    id: 8,
    name: 'Archer',
    count: 2,
  }
  const menu = mountExchange(state, 'en')
  menu.slot(0, 1).click()
  menu.click('[data-exchange-actions]')
  menu.click('[data-exchange-dismiss]')
  await respondToConfirmation('Cancel')
  expect(menu.command).not.toHaveBeenCalled()
  menu.click('[data-exchange-actions]')
  menu.click('[data-exchange-dismiss]')
  await respondToConfirmation('Dismiss')
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(113, 21, 1, 8, 2)
  expect(menu.slot(0, 0).disabled).toBe(true)
  state.heroExchange.heroes[0].army.slots[1] = emptyStack()
  menu.exchange.update(state)
  expect(menu.select('.exchange-summary').textContent).toContain(
    'Unit dismissed.',
  )
  menu.slot(0, 0).click()
  menu.click('[data-exchange-actions]')
  expect(menu.select('[data-exchange-dismiss]').disabled).toBe(true)
})

it.each([
  'lost turn',
  'changed troop count',
  'last remaining troop',
  'replaced hero',
  'replaced troop type',
])('discards a stale dismissal after %s', async (change) => {
  const state = heroExchangeState({ troopsOnly: true, garrison: true })
  state.heroExchange.heroes[0].army.slots[1] = {
    ...pikeman,
    id: 8,
    name: 'Archer',
    count: 2,
  }
  const menu = mountExchange(state, 'en')
  menu.slot(0, 1).click()
  menu.click('[data-exchange-actions]')
  menu.click('[data-exchange-dismiss]')

  const changedState = structuredClone(state)
  const changedHero = changedState.heroExchange.heroes[0]
  const changedSlots = changedHero.army.slots
  if (change === 'lost turn') changedState.turn = false
  if (change === 'changed troop count') changedSlots[1].count = 3
  if (change === 'last remaining troop') changedSlots[0] = emptyStack()
  if (change === 'replaced hero') changedHero.id = 42
  if (change === 'replaced troop type') changedSlots[1].id = 92
  menu.exchange.update(changedState)
  await respondToConfirmation('Dismiss')

  expect(menu.command).not.toHaveBeenCalled()
  expect(menu.slot(0, 1).textContent).toContain('Archer')
})
