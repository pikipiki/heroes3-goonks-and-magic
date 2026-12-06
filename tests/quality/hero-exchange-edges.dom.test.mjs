import { expect, it, vi } from 'vitest'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'

async function confirmDialog(label) {
  const dialog = document.querySelector('.MuiDialog-root [role="dialog"]')
  const buttons = [...dialog.querySelectorAll('button')]
  buttons.find((button) => button.textContent.trim() === label).click()
  await vi.advanceTimersByTimeAsync(500)
}

function buildEquipmentAndTroopState() {
  return heroExchangeState({
    heroes: [
      {
        id: 21,
        name: 'Lys',
        owned: true,
        army: { needsLastStack: true, slots: [pikemen(6), emptyStack()] },
        slots: [
          {
            slot: 99,
            id: 30,
            name: 'Mystic Orb',
            icon: 11,
            backpack: false,
            destinations: [99],
          },
          { slot: 100, id: 31, name: 'Locked Ring', icon: 12, backpack: false },
        ],
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: {
          needsLastStack: false,
          slots: [{ id: 2, name: 'Archers', count: 3 }, emptyStack()],
        },
        slots: [
          {
            slot: 99,
            id: 40,
            name: 'Shield',
            icon: 14,
            backpack: false,
            destinations: [99],
          },
          {
            slot: 101,
            id: undefined,
            name: '',
            backpack: true,
            destinations: [],
          },
        ],
      },
    ],
  })
}

it('covers English equipment swaps, missing target id fallback, and duplicate update no-op', () => {
  const state = buildEquipmentAndTroopState()
  const { exchange, command, select, click, slot } = mountExchange(state, 'en')

  slot(0, 99).click()
  slot(1, 99).click()
  expect(select('.exchange-summary').textContent).toContain(
    'Both items will swap heroes.',
  )
  slot(0, 100).click()
  expect(select('.exchange-summary').textContent).toContain(
    'No compatible slot on the other hero.',
  )

  const openTargetState = structuredClone(state)
  openTargetState.heroExchange.heroes[0].slots[0].destinations = [101]
  exchange.update(openTargetState)
  slot(0, 99).click()
  slot(1, 101).click()
  expect(select('.exchange-summary').textContent).toContain(
    'The item will join the other hero.',
  )
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledWith(92, 0, 99, 101, 30, -1)

  const idleState = structuredClone(openTargetState)
  idleState.heroExchange.heroes[1].slots[1] = {
    slot: 101,
    id: 30,
    name: 'Mystic Orb',
    icon: 11,
    backpack: true,
    destinations: [],
  }
  exchange.update(idleState)
  exchange.update(idleState)
  expect(select('.exchange-summary').textContent).toContain(
    'Transfer complete.',
  )
  click('[data-exchange-close]')
  expect(command).toHaveBeenCalledWith(93)
})

it('covers English split controls, quantity steppers without destination, and troop swap summary', () => {
  const state = buildEquipmentAndTroopState()
  const { command, select, click, slot } = mountExchange(state, 'en')

  click('[data-exchange-tab="troops"]')
  slot(0, 0).click()
  click('[data-exchange-actions]')
  select('.exchange-actions-menu [role="menu"]').click()
  expect(select('[data-exchange-actions]').ariaExpanded).toBe('false')
  expect(command).not.toHaveBeenCalled()
  click('[data-exchange-actions]')
  select('.exchange-actions-menu [data-exchange-split]').click()
  const qtyInput = select('[data-exchange-quantity]')
  qtyInput.value = 'abc'
  qtyInput.dispatchEvent(new Event('input', { bubbles: true }))
  expect(select('[data-exchange-confirm]').disabled).toBe(true)

  click('[data-exchange-reset]')
  click('[data-exchange-actions]')
  select('.exchange-actions-menu [data-exchange-split]').click()
  expect(select('[data-exchange-quantity]').value).toBe('2')

  click('[data-exchange-qty-delta="1"]')
  click('[data-exchange-qty-delta="1"]')
  click('[data-exchange-qty-delta="1"]')
  expect(select('[data-exchange-qty-delta="1"]').disabled).toBe(true)

  click('[data-exchange-reset]')
  slot(1, 0).click()
  expect(select('.exchange-summary').textContent).toContain(
    'Both units will swap heroes.',
  )
})

it('covers French dismissal receipt and timeout, closing re-render, and ignored events', async () => {
  const state = heroExchangeState({
    troopsOnly: true,
    heroes: [
      {
        id: 21,
        name: 'Lys',
        owned: true,
        army: { needsLastStack: true, slots: [pikemen(1)] },
        slots: [],
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: { needsLastStack: true, slots: [pikemen(4), pikemen(5)] },
        slots: [],
      },
    ],
  })
  const { panel, exchange, command, select, click, slot } = mountExchange(
    state,
    'fr',
  )

  slot(0, 0).click()
  expect(select('.exchange-summary').textContent).toContain(
    'Chaque héros doit garder au moins une créature.',
  )
  click('[data-exchange-reset]')

  slot(1, 0).click()
  click('[data-exchange-actions]')
  select('.exchange-actions-menu [data-exchange-dismiss]').click()
  await confirmDialog('Renvoyer')
  expect(command).toHaveBeenCalledWith(113, 24, 0, pikemen(4).id, 4)
  vi.advanceTimersByTime(8000)
  expect(select('.exchange-summary').textContent).toContain(
    'Renvoi non confirmé. Réessaie.',
  )

  slot(1, 0).click()
  click('[data-exchange-actions]')
  select('.exchange-actions-menu [data-exchange-dismiss]').click()
  await confirmDialog('Renvoyer')
  const dismissedState = structuredClone(state)
  dismissedState.heroExchange.heroes[1].army.slots[0] = emptyStack()
  exchange.update(dismissedState)
  expect(select('.exchange-summary').textContent).toContain('Troupe renvoyée.')

  const closeBtn = select('[data-exchange-close]')
  closeBtn.dispatchEvent(new Event('input', { bubbles: true }))
  panel.dispatchEvent(new MouseEvent('click', { bubbles: true }))

  closeBtn.click()
  const whileClosing = structuredClone(dismissedState)
  whileClosing.heroExchange.heroes[1].army.slots[1] = pikemen(3)
  exchange.update(whileClosing)
  expect(select('[data-exchange-close]').disabled).toBe(true)
  select('[data-exchange-close]').dispatchEvent(
    new MouseEvent('click', { bubbles: true }),
  )
})

it('requires a new dismissal confirmation when the native troop count changes', async () => {
  const state = heroExchangeState({ troopsOnly: true })
  state.heroExchange.heroes[0].army.slots[1] = pikemen(2)
  const { exchange, command, select, click, slot } = mountExchange(state, 'en')
  const prompt = () => {
    click('[data-exchange-actions]')
    select('.exchange-actions-menu [data-exchange-dismiss]').click()
    return document.querySelector('.MuiDialog-root [role="dialog"]')
  }

  slot(0, 0).click()
  expect(prompt().textContent).toContain('Piquiers × 6')
  const updated = structuredClone(state)
  updated.heroExchange.heroes[0].army.slots[0] = pikemen(4)
  exchange.update(updated)
  await confirmDialog('Dismiss')

  expect(command).not.toHaveBeenCalled()
  expect(select('.exchange-summary h3').textContent).toBe('Piquiers × 4')
  expect(prompt().textContent).toContain('Piquiers × 4')
  await confirmDialog('Dismiss')
  expect(command).toHaveBeenCalledExactlyOnceWith(113, 21, 0, pikemen(4).id, 4)
})

it('provides a fallback description when joining has no troops', () => {
  const emptyJoining = heroExchangeState({
    troopsOnly: true,
    joining: true,
    heroes: [
      {
        id: 90,
        name: 'Waiting',
        owned: true,
        army: { needsLastStack: false, slots: [emptyStack()] },
        slots: [],
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: { needsLastStack: true, slots: [pikemen(3)] },
        slots: [],
      },
    ],
  })
  const { panel } = mountExchange(emptyJoining, 'en')
  expect(panel.textContent).toContain('Unit will join your army')
})

function armyWithAdvice() {
  return heroExchangeState({
    troopsOnly: true,
    joining: true,
    heroes: [
      {
        id: 90,
        name: 'Waiting',
        owned: true,
        army: {
          needsLastStack: false,
          slots: [
            { id: 12, name: 'Angels', count: 10, level: 7, value: 5000 },
            { id: 1, name: 'Peasants', count: 1, level: 1, value: 15 },
          ],
        },
        slots: [],
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: {
          needsLastStack: true,
          slots: [
            { id: 2, name: 'Pikemen', count: 5, level: 1, value: 80 },
            { id: 3, name: 'Archers', count: 5, level: 2, value: 120 },
            { id: 4, name: 'Griffins', count: 5, level: 3, value: 240 },
            { id: 5, name: 'Swordsmen', count: 5, level: 4, value: 360 },
            { id: 6, name: 'Monks', count: 5, level: 5, value: 480 },
            { id: 7, name: 'Cavaliers', count: 5, level: 6, value: 900 },
            { id: 8, name: 'Champions', count: 5, level: 6, value: 1200 },
          ],
        },
        slots: [],
      },
    ],
  })
}

it('can cancel finishing and shows advice for a unit with no target', () => {
  const { panel, select, click } = mountExchange(armyWithAdvice(), 'en')
  click('[data-exchange-close]')
  expect(select('.exchange-summary').textContent).toContain(
    'Finish without these units:',
  )
  click('[data-exchange-cancel-finish]')

  select('[data-exchange-advice="0:1"]').click()
  const noTargetDialog = panel.querySelector('dialog.exchange-advice-dialog')
  expect(noTargetDialog).not.toBeNull()
  noTargetDialog.querySelector('button').click()
  expect(noTargetDialog.open).toBe(false)
  noTargetDialog.dispatchEvent(new Event('close'))
  expect(noTargetDialog.isConnected).toBe(false)
})

it('discards an advice selection after the native exchange takes over', () => {
  const adviceState = armyWithAdvice()
  const { panel, exchange, select } = mountExchange(adviceState, 'en')
  select('[data-exchange-advice="0:0"]').click()
  const staleClassic = structuredClone(adviceState)
  staleClassic.turn = false
  staleClassic.heroExchange.classicOnly = true
  exchange.update(staleClassic)
  const adviceDialog = panel.querySelector('dialog.exchange-advice-dialog')
  adviceDialog.querySelector('.primary').click()
  expect(select('.exchange-summary h3')).toBeNull()
})
