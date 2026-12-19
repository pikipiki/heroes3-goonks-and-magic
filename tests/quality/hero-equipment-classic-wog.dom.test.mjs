import { expect, it } from 'vitest'
import { setLanguage } from '../../web/i18n.mjs'
import {
  armyState,
  mountEquipment,
  pikemen,
} from './hero-equipment-variant-fixtures.mjs'

it('opens spy orders through the Scouting card in both languages', () => {
  const view = mountEquipment('en')
  const skills = [{ name: 'Scouting', mastery: 'Expert', espionage: true }]
  const state = armyState([pikemen], { skills })
  const orders = () => view.panel.querySelector('[data-hero-espionage]')

  view.equipment.update({ ...state, turn: false })
  view.tab('skills')
  expect(orders().textContent).toBe('Give spy orders')
  expect(orders().disabled).toBe(true)
  orders().click()
  expect(view.command).not.toHaveBeenCalled()

  view.equipment.update(state)
  setLanguage('fr')
  expect(orders().textContent).toBe('Donner des ordres à l’espion')
  orders().click()
  expect(view.command).toHaveBeenCalledExactlyOnceWith(124, state.heroWindow.id)
})

it('retains the focused destroy control separately from reserve', () => {
  const view = mountEquipment('en')
  const warMachines = [
    { name: 'Ballista', artifact: 4, active: true, discard: 4 },
  ]
  const state = armyState([pikemen], { warMachines })
  view.equipment.update(state)
  view.tab('war-machines')
  const action = (kind) =>
    view.panel.querySelector(`[data-war-machine-active="${kind}"]`)

  const destroy = action(2)
  destroy.focus()
  setLanguage('fr')
  expect(action(2)).not.toBe(destroy)
  expect(document.activeElement).toBe(action(2))
  action(2).click()
  expect(view.command).toHaveBeenLastCalledWith(117, state.heroWindow.id, 4, 2)

  const reserve = action(0)
  reserve.focus()
  setLanguage('en')
  expect(action(0)).not.toBe(reserve)
  expect(document.activeElement).toBe(action(0))
})
