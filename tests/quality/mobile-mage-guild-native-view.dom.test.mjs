import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment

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

it('reparents the same native mage guild surface and restores it on the next town state', () => {
  const command = environment.runtime._vcmiMobileCommand
  const mobile = document.querySelector('#mobile-app')
  const scene = mobile.querySelector('#mobile-scene')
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
      spells: [{ id: 15, name: 'Projectile magique', level: 1 }],
    },
  }
  sendState(townState, environment)
  command.mockClear()
  mobile.querySelector('[data-ui=town-guild]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(39, 22, 0, 0, 0, 0)
  sendState(guildState, environment)

  const guild = mobile.querySelector('.mobile-mage-guild')
  expect(guild.querySelector('[data-guild-spell]').textContent).toContain(
    'Projectile magique',
  )
  guild.querySelector('[data-guild-view]').click()
  expect(mobile.dataset.mageGuildView).toBe('classic')
  expect(guild.querySelector('.mage-guild-native-viewport #mobile-scene')).toBe(
    scene,
  )
  expect(guild.querySelector('[data-guild-spell]')).toBeNull()
  expect(command).toHaveBeenCalledTimes(1)

  guild.querySelector('[data-guild-close]').click()
  expect(command).toHaveBeenLastCalledWith(0, 0, 0, 0, 0, 0)
  sendState(townState, environment)
  expect(scene.parentElement).toBe(sceneHome)
  expect(mobile.querySelector('.mobile-mage-guild')).toBeNull()
  sendState(guildState, environment)
  expect(mobile.dataset.mageGuildView).toBe('mobile')
  expect(guild.querySelector('[data-guild-spell]')).not.toBeNull()
})
