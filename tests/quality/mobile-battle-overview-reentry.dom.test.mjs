import { within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { fitNativeBattle } from '../../web/battle-scene.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { readyStrategicSurface } from './mobile-battle-surface-fixtures.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment

afterEach(() => {
  installScreenComponents().dispose()
  environment?.restore()
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const strategicLabel = /^(?:Action view|Écran d’action)/

it('returns from the portrait battle overview when the final order ends the battle immediately', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  const root = document.querySelector('#mobile-app')
  setElementSize(root, 390, 844)
  setElementSize(root.querySelector('.mobile-play'), 390, 730)
  setElementSize(root.querySelector('#mobile-scene'), 390, 460)

  const ally = { stackId: 1, id: 1, name: 'Archer', count: 10, x: 160, y: 260 }
  const enemy = {
    stackId: 2,
    id: 2,
    name: 'Goblin',
    count: 1,
    x: 420,
    y: 260,
    enemy: true,
    canMeleeAt: true,
  }
  const battle = {
    mode: 'battle',
    turn: true,
    round: 2,
    canAct: true,
    activeStack: ally.stackId,
    activeUnit: ally,
    battleUnits: [ally, enemy],
    battleCells: [{ hex: 25, x: enemy.x, y: enemy.y, actionLabel: 'Attack' }],
  }
  const landing = { mode: 'map', turn: true, heroId: 1, heroName: 'Catherine' }
  const command = environment.runtime._vcmiMobileCommand
  command.mockImplementation((category, operation) => {
    if (category === 14 && operation === 4) sendState(landing, environment)
  })
  vi.advanceTimersByTime(500)
  expect(within(root).queryByLabelText(strategicLabel)).toBeNull()
  sendState(battle, environment)
  const overview = readyStrategicSurface(root, 390, 270)
  environment.runFrame(520)
  expect(root.dataset.battleLayout).toBe('dual')
  expect(within(root).getByLabelText(strategicLabel)).toBe(overview)

  const geometry = fitNativeBattle(390, 270, null, 'whole')
  const clientX = geometry.dx + (enemy.x - geometry.x) * geometry.scale
  const clientY = geometry.dy + (enemy.y - 30 - geometry.y) * geometry.scale
  for (const type of ['pointerdown', 'pointerup']) {
    const pointer = new MouseEvent(type, { clientX, clientY, bubbles: true })
    Object.defineProperty(pointer, 'pointerId', { value: 1 })
    overview.dispatchEvent(pointer)
  }

  expect(command.mock.calls.filter(([category]) => category === 14)).toEqual([
    [14, 4, 25, 0, 0, 0],
  ])
  expect(root.dataset.mode).toBe('map')
  expect(root.dataset.battleLayout).toBe('native')
  expect(overview.isConnected).toBe(false)
  expect(within(root).queryByLabelText(strategicLabel)).toBeNull()
})
