import { heroArmySlotName } from './hero-army-test-names.mts'
import { expect, it } from 'vitest'
import { setLanguage } from '../../web/i18n.mjs'
import {
  armyState,
  mountEquipment,
  pikemen,
} from './hero-equipment-variant-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

const actionNames = [
  /^(?:Hold in reserve|Garder en réserve)/u,
  undefined,
  /^(?:Destroy war machine|Détruire la machine)$/u,
]

it('opens spy orders through the Scouting card in both languages', async () => {
  const view = mountEquipment('en')
  const skills = [{ name: 'Scouting', mastery: 'Expert', espionage: true }]
  const state = armyState([pikemen], { skills })
  const player = playerControls(view.panel)

  const orders = () =>
    player.button(/^(?:Give spy orders|Donner des ordres à l’espion)$/u)

  view.equipment.update({ ...state, turn: false })
  view.tab('skills')

  expect(orders().textContent).toBe('Give spy orders')
  expect(orders().disabled).toBe(true)

  await player.user.click(orders())

  expect(view.command).not.toHaveBeenCalled()

  view.equipment.update(state)
  setLanguage('fr')

  expect(orders().textContent).toBe('Donner des ordres à l’espion')

  await player.user.click(orders())

  expect(view.command).toHaveBeenCalledExactlyOnceWith(124, state.heroWindow.id)
})

it('returns to the army when the hero loses the last war machine', () => {
  const view = mountEquipment('en')
  const machine = { name: 'Ballista', artifact: 4, active: true, discard: 4 }
  const state = armyState([pikemen], { warMachines: [machine] })

  delete state.heroWindow.slots
  view.equipment.update(state)
  view.tab('war-machines')

  const player = playerControls(view.panel)

  expect(player.button(actionNames[2])).toBeTruthy()

  view.equipment.update(armyState([pikemen]))

  expect(player.findButton(actionNames[2])).toBeNull()
  expect(player.button(heroArmySlotName('Pikeman × 10'))).toBeTruthy()
})

it('retains the focused destroy control separately from reserve', async () => {
  const view = mountEquipment('en')
  const warMachines = [
    { name: 'Ballista', artifact: 4, active: true, discard: 4 },
  ]
  const state = armyState([pikemen], { warMachines })

  view.equipment.update(state)
  view.tab('war-machines')

  const player = playerControls(view.panel)

  const action = (kind) => player.button(actionNames[kind])

  const destroy = action(2)

  destroy.focus()
  setLanguage('fr')

  expect(action(2)).not.toBe(destroy)
  expect(document.activeElement).toBe(action(2))

  await player.user.click(action(2))

  expect(view.command).toHaveBeenLastCalledWith(117, state.heroWindow.id, 4, 2)

  const reserve = action(0)

  reserve.focus()
  setLanguage('en')

  expect(action(0)).not.toBe(reserve)
  expect(document.activeElement).toBe(action(0))
})
