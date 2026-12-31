import { within } from 'storybook/test'
import { expect, it } from 'vitest'
import {
  armyState,
  mountEquipment,
  pikemen,
} from './hero-equipment-variant-fixtures.mts'
import { playerControls } from './mobile-user-fixtures.mts'

const henchman = {
  revision: 4,
  alive: true,
  level: 1,
  unit: pikemen,
  bannerEnabled: true,
  bannerStyle: -1,
  canEquipHeldBanner: true,
}

interface HeldBannerHeroWindow {
  id: number
  name: string
  henchman?: typeof henchman
}

interface HeldBannerState {
  heroWindow: HeldBannerHeroWindow
  armies: { id: number; name: string }[]
}

function stateWithHeldBanner(
  heroId: number,
  heroName: string,
): HeldBannerState {
  const state = armyState([pikemen], {
    id: heroId,
    name: heroName,
    henchman,
    picked: { name: 'Warlord’s Banner' },
  })

  if (state.armies[0] === undefined) {
    throw new Error('Missing army fixture')
  }

  state.armies[0].id = heroId
  state.armies[0].name = heroName

  return state
}

it('allows a second hero to equip a banner at the same native revision', async () => {
  const { command, equipment, panel, tab } = mountEquipment('en')
  const player = playerControls(panel)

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
  const player = playerControls(panel)

  const bannerAction = () => player.button('Give held banner')

  equipment.update(stateWithHeldBanner(5, 'Orrin'))
  tab('henchman')

  command.mockImplementationOnce(() => {
    bannerAction().click()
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

it('shows skills with partial engine details after the companion leaves', async () => {
  const { equipment, panel, tab } = mountEquipment('en')
  const player = playerControls(panel)
  const snapshot = stateWithHeldBanner(5, 'Orrin')
  const current = {
    ...snapshot,
    heroWindow: {
      ...snapshot.heroWindow,
      picked: undefined,
      henchman: undefined,
      specialty: {
        name: 'Ballista',
        sourceProgression: { attackDefense: 5, damage: 10, healthPercent: 20 },
      },
      luck: { value: '+1' },
      skills: [{ description: 'Unidentified secondary skill' }],
    },
  }

  equipment.update(snapshot)
  tab('henchman')
  equipment.update(current)
  await player.press('Skills')

  expect(panel.textContent).toContain('Unidentified secondary skill')
  expect(panel.textContent).toContain('Luck')
  expect(player.findButton('Give held banner')).toBeNull()
})
