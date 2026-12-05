import { afterEach, expect, it, vi } from 'vitest'
import { renderArmyPanel } from '../../web/army-panel.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { mountArmy } from './army-panel-fixtures.mjs'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const splitBox = (view) => view.panel.querySelector('#army-split')
const amountBox = (view) => view.panel.querySelector('input[type=number]')

it('selects a troop, toggles it off and moves it to another slot', () => {
  const view = mountArmy(renderArmyPanel, { onInfo: undefined })
  expect(view.status()).toBe('Choose a unit, then choose its destination.')
  view.slot(1, 1).click()
  expect(view.status()).toBe('Choose a unit, then choose its destination.')
  view.slot(1, 0).click()
  expect(view.status()).toBe('Pikemen × 12 · Choose the destination.')
  expect(view.slot(1, 0).getAttribute('aria-pressed')).toBe('true')
  expect(splitBox(view).disabled).toBe(false)
  expect(amountBox(view).value).toBe('6')
  view.slot(1, 0).click()
  expect(view.slot(1, 0).getAttribute('aria-pressed')).toBe('false')
  view.slot(1, 0).click()
  view.slot(2, 3).click()
  expect(view.onMove).toHaveBeenCalledWith({
    fromArmy: 1,
    fromSlot: 0,
    toArmy: 2,
    toSlot: 3,
    amount: 0,
  })
  expect(view.status()).toBe('Moving…')
  view.slot(2, 0).click()
  expect(view.onMove).toHaveBeenCalledOnce()
})

it('splits only into an empty slot with a valid amount', () => {
  const archers = mountArmy(renderArmyPanel)
  archers.slot(1, 2).click()
  expect(splitBox(archers).disabled).toBe(true)
  archers.slot(1, 2).click()
  expect(archers.onInfo).toHaveBeenCalledWith(1, 2)
  archers.body.remove()
  const view = mountArmy(renderArmyPanel)
  view.slot(1, 0).click()
  splitBox(view).checked = true
  splitBox(view).dispatchEvent(new Event('change'))
  expect(amountBox(view).disabled).toBe(false)
  view.slot(2, 0).click()
  expect(view.onMessage).toHaveBeenLastCalledWith(
    'Choose an empty slot to split.',
  )
  amountBox(view).value = '12'
  view.slot(1, 1).click()
  expect(view.onMessage).toHaveBeenLastCalledWith(
    'Choose an amount between 1 and 11.',
  )
  amountBox(view).value = '2.5'
  view.slot(1, 1).click()
  amountBox(view).value = '0'
  view.slot(1, 1).click()
  expect(view.onMessage).toHaveBeenCalledTimes(4)
  amountBox(view).value = '4'
  view.slot(1, 1).click()
  expect(view.onMove).toHaveBeenCalledWith({
    fromArmy: 1,
    fromSlot: 0,
    toArmy: 1,
    toSlot: 1,
    amount: 4,
  })
  const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true })
  amountBox(view).dispatchEvent(enter)
  expect(enter.defaultPrevented).toBe(true)
  const other = new KeyboardEvent('keydown', { key: 'a', cancelable: true })
  amountBox(view).dispatchEvent(other)
  expect(other.defaultPrevented).toBe(false)
})

it('opens details and management from the More menu, in French', () => {
  localeSession.language = 'fr'
  const view = mountArmy(renderArmyPanel)
  const more = view.panel.querySelector('.ui-overflow-trigger')
  expect(more.textContent).toBe('Plus')
  expect(more.disabled).toBe(true)
  view.slot(1, 0).click()
  expect(more.disabled).toBe(false)
  expect(view.status()).toBe('Pikemen × 12 · Choisis la destination.')
  const [details, manage] = [
    ...view.panel.querySelectorAll('.army-dock button'),
  ].filter((button) => ['Fiche', 'Gérer'].includes(button.textContent))
  details.click()
  expect(view.onInfo).toHaveBeenCalledWith(1, 0)
  manage.click()
  expect(view.onManage).toHaveBeenCalledWith(1, 0)
  view.panel.querySelector('.army-back').click()
  expect(view.onBack).toHaveBeenCalledOnce()
  view.slot(2, 1).click()
  expect(view.status()).toBe('Déplacement en cours…')
  details.click()
  manage.click()
  expect(view.onInfo).toHaveBeenCalledOnce()
  expect(view.onManage).toHaveBeenCalledOnce()
})

it('puts details and management in the dock without a back action', () => {
  const view = mountArmy(renderArmyPanel, { onBack: undefined })
  expect(view.panel.querySelector('.ui-overflow-trigger')).toBeNull()
  const actions = [
    ...view.panel.querySelectorAll('.army-transfer-tools > button'),
  ]
  expect(actions.map((button) => button.textContent)).toEqual([
    'Manage',
    'Details',
  ])
  expect(actions.every((button) => button.disabled)).toBe(true)
  view.slot(1, 0).click()
  actions.forEach((button) => button.click())
  expect(view.onManage).toHaveBeenCalledExactlyOnceWith(1, 0)
  expect(view.onInfo).toHaveBeenCalledExactlyOnceWith(1, 0)
})

it('omits controls with no command handler', () => {
  const view = mountArmy(renderArmyPanel, {
    onBack: undefined,
    onManage: undefined,
    onInfo: undefined,
  })
  expect(view.panel.querySelector('.ui-overflow-trigger')).toBeNull()
  view.slot(1, 0).click()
  expect(view.panel.querySelector('.army-transfer-tools > button')).toBeNull()
})

it('shows a read-only roster outside the player turn', () => {
  const view = mountArmy(renderArmyPanel, {
    readOnly: true,
    onManage: undefined,
    onBack: undefined,
  })
  expect(view.status()).toBe('Available on your turn')
  expect(view.panel.querySelector('#army-split')).toBeNull()
  view.slot(1, 0).click()
  expect(view.status()).toBe('Pikemen × 12')
  view.slot(2, 0).click()
  expect(view.status()).toBe('Pikemen × 3')
  view.slot(2, 4).click()
  expect(view.onMove).not.toHaveBeenCalled()
  localeSession.language = 'fr'
  const french = mountArmy(renderArmyPanel, { readOnly: true })
  expect(french.status()).toBe('Disponible à ton tour')
})
