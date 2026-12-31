import { expect, it } from 'vitest'
import { heroExchangeState } from './hero-exchange-fixtures.mts'
import {
  announceDialogClosed,
  sendLateEvent,
} from './browser-signal-fixtures.mts'
import { playExchange } from './hero-exchange-player-fixtures.mts'

it.each<['fr' | 'en', string, string]>([
  ['fr', 'Conseillé : fusionner', 'Sélectionner cet échange'],
  ['en', 'Recommended: merge', 'Select this swap'],
])(
  'preselects a recommended merge in %s without sending it to the engine',
  async (language, heading, preselect) => {
    const { button, slot, adviceDialog, press, openTab, command } =
      playExchange(heroExchangeState(), language)

    await openTab('troops')

    const advice = button('advice')

    if (advice === null) {
      throw new Error('Missing advice')
    }

    expect(advice.getAttribute('aria-label')).toContain(heading)

    await press('advice')

    const dialog = adviceDialog()
    const preselectButton = button('preselect')

    if (preselectButton === null) {
      throw new Error('Missing preselectButton')
    }

    if (!(dialog instanceof HTMLDialogElement)) {
      throw new Error('Missing dialog')
    }

    expect(preselectButton.textContent).toBe(preselect)
    expect(dialog.open).toBe(true)

    await press('preselect')

    expect(adviceDialog()).toBeNull()

    const receivingSlot = slot(1, 0)

    if (receivingSlot === undefined) {
      throw new Error('Missing receivingSlot')
    }

    expect(receivingSlot.classList.contains('can-receive')).toBe(true)

    const mergeConfirm = button('confirm')

    if (!(mergeConfirm instanceof HTMLButtonElement)) {
      throw new Error('Missing mergeConfirm')
    }

    expect(mergeConfirm.disabled).toBe(false)
    expect(command).not.toHaveBeenCalled()

    await press('confirm')

    expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, 1)
  },
)

it('keeps the comparison readable on the opponent’s turn without a selection action', async () => {
  const state = { ...heroExchangeState(), turn: false }
  const { button, adviceDialog, press, openTab, command } = playExchange(
    state,
    'en',
  )

  await openTab('troops')
  await press('advice')

  const dialog = adviceDialog()

  if (!(dialog instanceof HTMLDialogElement)) {
    throw new Error('Missing dialog')
  }

  expect(dialog.textContent).toContain('Recommended: merge')
  expect(button('preselect')).toBeNull()
  expect(dialog.open).toBe(true)

  await press('closeAdvice')

  expect(dialog.open).toBe(false)

  announceDialogClosed(dialog)

  expect(dialog.isConnected).toBe(false)
  expect(command).not.toHaveBeenCalled()
})

it('reopens advice with the current number of troops after a native receipt', async () => {
  const state = heroExchangeState()
  const { button, adviceDialog, press, openTab, selection, command, exchange } =
    playExchange(state, 'en')

  await openTab('troops')
  await press('advice')

  const preselect = button('preselect')
  const updated = structuredClone(state)

  if (updated.heroExchange.heroes[0].army.slots[0] === undefined) {
    throw new Error('Missing updated.heroExchange.heroes[0].army.slots[0]')
  }

  updated.heroExchange.heroes[0].army.slots[0].count = 3
  exchange.update(updated)

  if (preselect === null) {
    throw new Error('Missing preselect')
  }

  expect(preselect.isConnected).toBe(false)
  expect(adviceDialog()).toBeNull()
  expect(command).not.toHaveBeenCalled()

  await press('advice')

  const refreshed = adviceDialog()

  if (!(refreshed instanceof HTMLDialogElement)) {
    throw new Error('Missing refreshed')
  }

  expect(refreshed.textContent).toContain('Piquiers × 3')

  await press('preselect')

  const selectedName = selection()

  if (selectedName === null) {
    throw new Error('Missing selectedName')
  }

  expect(selectedName.textContent).toBe('Piquiers × 3')

  const receiptConfirm = button('confirm')

  if (!(receiptConfirm instanceof HTMLButtonElement)) {
    throw new Error('Missing receiptConfirm')
  }

  expect(receiptConfirm.disabled).toBe(false)
  expect(command).not.toHaveBeenCalled()

  await press('confirm')

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 2, 1)
})

it.each<['fr' | 'en', string]>([
  ['fr', 'Conseillé : fusionner'],
  ['en', 'Recommended: merge'],
])(
  'only offers a preselection in %s when there are troops to transfer',
  async (language, heading) => {
    const state = heroExchangeState()

    if (state.heroExchange.heroes[0].army.slots[0] === undefined) {
      throw new Error('Missing state.heroExchange.heroes[0].army.slots[0]')
    }

    state.heroExchange.heroes[0].army.slots[0].count = 1

    const { button, adviceDialog, press, openTab, command, exchange } =
      playExchange(state, language)

    await openTab('troops')
    await press('advice')

    const advice = adviceDialog()

    if (advice === null) {
      throw new Error('Missing advice')
    }

    expect(advice.textContent).toContain(heading)
    expect(button('preselect')).toBeNull()

    await press('closeAdvice')

    expect(command).not.toHaveBeenCalled()

    const receipt = structuredClone(state)

    if (receipt.heroExchange.heroes[0].army.slots[0] === undefined) {
      throw new Error('Missing receipt.heroExchange.heroes[0].army.slots[0]')
    }

    receipt.heroExchange.heroes[0].army.slots[0].count = 2
    exchange.update(receipt)
    await press('advice')
    await press('preselect')

    expect(command).not.toHaveBeenCalled()

    await press('confirm')

    expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 1, 1)
  },
)

it.each<[string, { mode: string; turn: boolean; classicOnly?: boolean }]>([
  [
    'native exchange',
    { mode: 'hero-exchange', turn: false, classicOnly: true },
  ],
  ['map', { mode: 'map', turn: true }],
])(
  'unmounts open advice when the bridge switches to %s',
  async (transition, receipt) => {
    const state = heroExchangeState()
    const {
      button,
      adviceDialog,
      press,
      openTab,
      selection,
      command,
      exchange,
    } = playExchange(state, 'en')

    await openTab('troops')
    await press('advice')

    const dialog = adviceDialog()
    const preselect = button('preselect')

    if (!(dialog instanceof HTMLDialogElement)) {
      throw new Error('Missing dialog')
    }

    if (preselect === null) {
      throw new Error('Missing preselect')
    }

    expect(dialog.open).toBe(true)

    const next = {
      ...receipt,
      heroExchange: { ...state.heroExchange, classicOnly: receipt.classicOnly },
    }

    exchange.update(next)

    expect(adviceDialog()).toBeNull()
    expect(dialog.isConnected).toBe(false)

    sendLateEvent(preselect, 'click')

    expect(selection()).toBeNull()
    expect(command).not.toHaveBeenCalled()

    exchange.update(state)
    exchange.showMobile()
    await openTab('troops')
    await press('advice')

    const reopened = adviceDialog()

    expect(reopened).not.toBe(dialog)

    if (!(reopened instanceof HTMLDialogElement)) {
      throw new Error('Missing reopened')
    }

    expect(reopened.open).toBe(true)

    announceDialogClosed(dialog)

    expect(adviceDialog()).toBe(reopened)

    exchange.update(next)

    expect(reopened.isConnected).toBe(false)
    expect(command).not.toHaveBeenCalled()
  },
)

it('removes the reopened advice when a campaign starts after a late close of the first', async () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { adviceDialog, press, exchange, panel } = playExchange(state, 'en')

  await press('advice')

  const former = adviceDialog()
  const refreshed = structuredClone(state)

  if (refreshed.heroExchange.heroes[0].army.slots[0] === undefined) {
    throw new Error('Missing refreshed.heroExchange.heroes[0].army.slots[0]')
  }

  refreshed.heroExchange.heroes[0].army.slots[0].count = 3
  exchange.update(refreshed)
  await press('advice')

  const reopened = adviceDialog()

  if (!(former instanceof HTMLDialogElement)) {
    throw new Error('Missing former')
  }

  if (panel === null) {
    throw new Error('Missing panel')
  }

  if (!(reopened instanceof HTMLDialogElement)) {
    throw new Error('Missing reopened')
  }

  announceDialogClosed(former)

  expect(exchange.hold({ mode: 'map', campaignPending: true })).toBe(true)
  expect(panel.isConnected).toBe(true)
  expect(reopened.isConnected).toBe(false)
})

it('keeps advice readable during a transfer and restores selection on receipt', async () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { button, adviceDialog, press, pick, command, exchange, panel } =
    playExchange(state, 'en')

  await pick(0, 0)
  await pick(1, 0)
  await press('confirm')

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, 1)

  await press('advice')

  const pending = adviceDialog()

  if (pending === null) {
    throw new Error('Missing pending')
  }

  if (panel === null) {
    throw new Error('Missing panel')
  }

  expect(pending.textContent).toContain('Recommended: merge')
  expect(button('preselect')).toBeNull()

  await press('closeAdvice')

  expect(command).toHaveBeenCalledTimes(1)

  const receipt = structuredClone(state)
  const [sender, recipient] = receipt.heroExchange.heroes

  if (sender.army.slots[0] === undefined) {
    throw new Error('Missing sender.army.slots[0]')
  }

  sender.army.slots[0].count = 1

  if (recipient.army.slots[0] === undefined) {
    throw new Error('Missing recipient.army.slots[0]')
  }

  recipient.army.slots[0].count = 7
  exchange.update(receipt)

  expect(pending.isConnected).toBe(false)
  expect(panel.textContent).toContain('Transfer complete.')

  sender.army.slots[0].count = 2
  exchange.update(receipt)
  await press('advice')

  const refreshed = adviceDialog()

  if (!(refreshed instanceof HTMLDialogElement)) {
    throw new Error('Missing refreshed')
  }

  expect(refreshed.open).toBe(true)

  const preselectControl = button('preselect')

  if (!(preselectControl instanceof HTMLButtonElement)) {
    throw new Error('Missing preselectControl')
  }

  expect(preselectControl.disabled).toBe(false)
  expect(command).toHaveBeenCalledTimes(1)
})
