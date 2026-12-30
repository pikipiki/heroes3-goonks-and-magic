import { within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { fitNativeBattle } from '../../web/battle-scene.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { readyStrategicSurface } from './mobile-battle-surface-fixtures.mjs'
import { sendState, setElementSize } from './mobile-fixtures.mts'
import { closeGame, openGame } from './mobile-game-fixtures.mts'
import { touchGestures } from './mobile-user-fixtures.mts'

let environment: Awaited<ReturnType<typeof openGame>>['env']

afterEach(() => closeGame(environment))

const strategicLabel = /^(?:Action view|Écran d’action)/

it('returns from the portrait battle overview when the final order ends the battle immediately', async () => {
  const { env, root, scene, player } = await openGame({
    prepare: () => (localeSession.language = 'en'),
  })

  environment = env
  setElementSize(scene, 390, 460)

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
  const finger = touchGestures(player.user, overview)

  await finger.press(clientX, clientY)
  await finger.release(clientX, clientY)

  expect(command.mock.calls.filter(([category]) => category === 14)).toEqual([
    [14, 4, 25, 0, 0, 0],
  ])
  expect(root.dataset.mode).toBe('map')
  expect(root.dataset.battleLayout).toBe('native')
  expect(overview.isConnected).toBe(false)
  expect(within(root).queryByLabelText(strategicLabel)).toBeNull()
})
