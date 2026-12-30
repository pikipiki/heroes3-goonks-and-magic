import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  battlePlayer,
  mobileScene,
  mobileShell,
} from './battle-player-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mts'
import { installMobileEnv, sendState } from './mobile-fixtures.mts'

let environment: ReturnType<typeof installMobileEnv>

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('reparents the same native mage guild surface and restores it on the next town state', async () => {
  const command = environment.runtime._vcmiMobileCommand
  const mobile = mobileShell()
  const scene = mobileScene()
  const sceneHome = scene.parentElement
  const townState = {
    mode: 'town',
    turn: true,
    buildings: [
      { id: 21, key: 'core:mageGuild1', built: true },
      { id: 22, key: 'core:mageGuild2', built: true },
      { id: 23, key: 'core:mageGuild3', built: false },
    ],
  }
  const guildState = {
    mode: 'mage-guild',
    turn: true,
    mageGuild: {
      town: 1,
      levels: 5,
      built: 2,
      spells: [{ id: 15, name: 'Projectile magique', level: 1, x: 1, y: 2 }],
    },
  }

  sendState(townState, environment)
  command.mockClear()
  await battlePlayer().pressMore('Guilde des mages')

  expect(command).toHaveBeenCalledExactlyOnceWith(39, 22, 0, 0, 0, 0)

  sendState(guildState, environment)

  const guildView = () => screen.queryByLabelText('Tour de magie')

  const guild = guildView()

  if (!(guild instanceof HTMLElement)) {
    throw new Error('Mage guild panel is unavailable')
  }

  const player = playerControls(guild)

  const spell = () => player.findButton(/Projectile magique/u)

  expect(spell()).not.toBeNull()

  await player.press('Vue classique')

  expect(mobile.dataset.mageGuildView).toBe('classic')
  expect(within(guild).getByLabelText('Scène de jeu tactile')).toBe(scene)
  expect(scene.closest('.mage-guild-native-viewport')).not.toBeNull()
  expect(spell()).toBeNull()
  expect(command).toHaveBeenCalledTimes(1)

  await player.press('Fermer')

  expect(command).toHaveBeenLastCalledWith(0, 0, 0, 0, 0, 0)

  sendState(townState, environment)

  expect(scene.parentElement).toBe(sceneHome)
  expect(guildView()).toBeNull()

  sendState(guildState, environment)

  expect(mobile.dataset.mageGuildView).toBe('mobile')
  expect(spell()).not.toBeNull()
})
