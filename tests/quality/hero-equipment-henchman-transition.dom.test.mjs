import { within } from 'storybook/test'
import { expect, it } from 'vitest'
import { signalPointer } from './dom-signal-fixtures.mjs'
import {
  armyState,
  mountEquipment,
  pikemen,
} from './hero-equipment-variant-fixtures.mjs'
import { playerIn } from './panel-player-fixtures.mjs'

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

it('allows a second hero to equip a banner at the same native revision', async () => {
  const { command, equipment, panel, tab } = mountEquipment('en')
  const player = playerIn(panel)
  const bannerAction = () => player.button('Give held banner')
  equipment.update(stateWithHeldBanner(5, 'Orrin'))
  tab('henchman')
  await player.press('Give held banner')
  expect(command).toHaveBeenCalledExactlyOnceWith(112, 5, 6, -1, -1, 4)
  expect(bannerAction().disabled).toBe(true)

  equipment.update(stateWithHeldBanner(6, 'Catherine'))
  expect(within(panel).getByRole('heading', { name: 'Catherine' })).toBeTruthy()
  expect(bannerAction().disabled).toBe(false)
  await player.press('Give held banner')
  expect(command).toHaveBeenNthCalledWith(2, 112, 6, 6, -1, -1, 4)
  expect(bannerAction().disabled).toBe(true)
})

it('blocks a duplicate banner order before the native command returns', async () => {
  const { command, equipment, panel, tab } = mountEquipment('en')
  const player = playerIn(panel)
  const bannerAction = () => player.button('Give held banner')
  equipment.update(stateWithHeldBanner(5, 'Orrin'))
  tab('henchman')

  command.mockImplementationOnce(() => {
    signalPointer(bannerAction(), 'click')
  })
  await player.press('Give held banner')
  expect(command).toHaveBeenCalledExactlyOnceWith(112, 5, 6, -1, -1, 4)
  expect(bannerAction().disabled).toBe(true)

  const current = stateWithHeldBanner(5, 'Orrin')
  current.heroWindow.henchman = { ...henchman, revision: 5 }
  equipment.update(current)
  expect(bannerAction().disabled).toBe(false)
  await player.press('Give held banner')
  expect(command).toHaveBeenNthCalledWith(2, 112, 5, 6, -1, -1, 5)
})
