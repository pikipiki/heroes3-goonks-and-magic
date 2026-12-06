import { expect, it } from 'vitest'
import {
  armyState,
  mountEquipment,
  pikemen,
} from './hero-equipment-variant-fixtures.mjs'

const henchman = {
  revision: 4,
  alive: true,
  level: 1,
  unit: pikemen,
  bannerEnabled: true,
  bannerStyle: -1,
  canEquipHeldBanner: true,
}

function stateWithHeldBanner(heroId, heroName) {
  const state = armyState([pikemen], {
    id: heroId,
    name: heroName,
    henchman,
    picked: { name: 'Warlord’s Banner' },
  })
  state.armies[0].id = heroId
  state.armies[0].name = heroName
  return state
}

it('allows a second hero to equip a banner at the same native revision', () => {
  const { command, equipment, panel, tab } = mountEquipment('en')
  const bannerAction = () => panel.querySelector('[data-henchman-action="6"]')
  equipment.update(stateWithHeldBanner(5, 'Orrin'))
  tab('henchman')
  bannerAction().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(112, 5, 6, -1, -1, 4)
  expect(bannerAction().disabled).toBe(true)

  equipment.update(stateWithHeldBanner(6, 'Catherine'))
  expect(panel.querySelector('h2').textContent).toBe('Catherine')
  expect(bannerAction().disabled).toBe(false)
  bannerAction().click()
  expect(command).toHaveBeenNthCalledWith(2, 112, 6, 6, -1, -1, 4)
  expect(bannerAction().disabled).toBe(true)
})

it('blocks a duplicate banner order before the native command returns', () => {
  const { command, equipment, panel, tab } = mountEquipment('en')
  const bannerAction = () => panel.querySelector('[data-henchman-action="6"]')
  equipment.update(stateWithHeldBanner(5, 'Orrin'))
  tab('henchman')

  command.mockImplementationOnce(() => {
    bannerAction().dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
  bannerAction().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(112, 5, 6, -1, -1, 4)
  expect(bannerAction().disabled).toBe(true)

  const current = stateWithHeldBanner(5, 'Orrin')
  current.heroWindow.henchman = { ...henchman, revision: 5 }
  equipment.update(current)
  expect(bannerAction().disabled).toBe(false)
  bannerAction().click()
  expect(command).toHaveBeenNthCalledWith(2, 112, 5, 6, -1, -1, 5)
})
