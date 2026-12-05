import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'
import { sampleTownState } from './town-building-menu-fixtures.mjs'

let env
let root

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv()
  await import('../../web/mobile.mjs')
  root = document.querySelector('#mobile-app')
  setElementSize(root, 390, 844)
  setElementSize(root.querySelector('#mobile-scene'), 390, 620, 48, 0)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  env.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const building = {
  id: 1,
  key: 'core:mageGuild1',
  name: 'Guilde des mages',
  allowed: true,
  built: false,
  state: 0,
  cost: [0, 0, 0, 0, 0, 0, 2000],
}
const built = { ...building, allowed: false, built: true, state: 2 }

async function openConstruction(townId) {
  const town = sampleTownState({
    armyTownId: townId,
    openTownHall: true,
    buildings: [building],
  })
  sendState(town, env)
  await vi.advanceTimersByTimeAsync(1600)
  expect(root.dataset.sheet).toBe('build')
  root.querySelector('[data-building-id="1"]').click()
  env.runtime._vcmiMobileCommand.mockClear()
  root.querySelector('[data-building-action]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledExactlyOnceWith(
    8,
    1,
    0,
    0,
    0,
    0,
  )
  return town
}

it('emphasizes a newly confirmed building only in the town that sent the command', async () => {
  const town = await openConstruction(19)
  const toast = root.querySelector('.toast-mobile')
  sendState({ ...town, armyTownId: 20, buildings: [built] }, env)
  expect(toast.textContent).not.toContain('New building:')

  sendState({ ...town, buildings: [built] }, env)
  expect(toast.textContent).toBe('New building: Guilde des mages')
  expect(root.dataset.sheet).toBeUndefined()

  sendState({ ...town, armyTownId: 20, buildings: [built] }, env)
  await vi.advanceTimersByTimeAsync(1600)
  expect(root.dataset.sheet).toBe('build')
  root.querySelector('[data-ui="close-sheet"]').click()
})

it('leaves the construction list usable when the confirmation arrives after expiry', async () => {
  const town = await openConstruction(24)
  await vi.advanceTimersByTimeAsync(10001)
  const toast = root.querySelector('.toast-mobile')
  expect(toast.textContent).toBe('Construction non confirmée.')

  sendState({ ...town, buildings: [built] }, env)
  expect(toast.textContent).not.toContain('New building:')
  expect(root.dataset.sheet).toBe('build')
  expect(root.querySelector('[data-building-action]')?.textContent).not.toMatch(
    /^(Construire|Build)$/,
  )
  root.querySelector('[data-ui="close-sheet"]').click()
})
