import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { createMapRequest } from '../../web/lobby-map-request.mjs'
import { updatePlayerOptions } from '../../web/lobby-player-options.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mjs'

const values = [2, 1, 72, 0, -1]
const lobbyState = {
  mode: 'lobby',
  lobbyReady: true,
  lobbyHumanCount: 1,
  difficulty: 2,
  selectedMap: 'Dragon Pass',
  wogOptions: [1, 0, 1],
}
const configured = {
  ...lobbyState,
  customMap: true,
  customMapOptions: { players: 2, humans: 1, size: 72, levels: 1 },
}

afterEach(() => {
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.replaceChildren()
  sessionStorage.clear()
})

function requestMap(state) {
  controlNetworkLimits()
  const command = vi.fn()
  const request = createMapRequest({
    getState: () => state,
    isBlocked: () => false,
    command,
    onChange: vi.fn(),
  })
  request.generate(values)
  return { command, request }
}

it('asks a reopened lobby for its default map only once', () => {
  const { command, request } = requestMap({ ...lobbyState, lobbyHumanCount: 2 })
  expect(request.observe({ mode: 'menu' })).toBe(true)
  const reopened = {
    ...lobbyState,
    selectedMap: '',
    maps: [
      { index: 4, name: 'Arrogance' },
      { index: 7, name: 'Dragon Pass' },
    ],
  }
  expect(request.observe(reopened)).toBe(true)
  expect(request.observe(reopened)).toBe(true)
  expect(command.mock.calls).toEqual([[0], [20, 1], [24, 7]])
  expect(request.observe(lobbyState)).toBe(true)
  expect(command).toHaveBeenLastCalledWith(48, ...values)
  expect(request.observe(lobbyState)).toBe(true)
  expect(request.observe(configured)).toBe(false)
  expect(command).toHaveBeenLastCalledWith(22)
})

it('restores one rule at a time and waits for the difficulty', () => {
  const { command, request } = requestMap(lobbyState)
  command.mockClear()
  const changed = { ...configured, difficulty: 1, wogOptions: [0, 1, 1] }
  request.observe(changed)
  request.observe(changed)
  expect(command.mock.calls).toEqual([
    [25, 2],
    [109, 0, 1],
  ])
  request.observe({ ...changed, wogOptions: [1, 1, 1] })
  expect(command).toHaveBeenLastCalledWith(109, 1, 0)
  request.observe({ ...changed, wogOptions: lobbyState.wogOptions })
  expect(request.starting).toBe(false)
  request.observe(configured)
  expect(request.starting).toBe(true)
  expect(command).toHaveBeenLastCalledWith(22)
})

it('names an income that the engine adds to the usual choices', () => {
  const menu = document.createElement('div')
  menu.innerHTML = '<div class="lobby-extra-options"></div>'
  document.body.append(menu)
  const show = (incomePercent) =>
    updatePlayerOptions(
      menu,
      [{ color: 0, name: 'Ada', faction: -1, factions: [], incomePercent }],
      vi.fn(),
      false,
    )
  show(100)
  show(137)
  expect(screen.getByRole('option', { name: '137 %' }).selected).toBe(true)
})

it('tells why the request stopped until the next one', () => {
  const { request } = requestMap(lobbyState)

  expect(request.failure).toBeNull()

  request.observe({ mode: 'dialog' })

  expect(request.failure).toBe('preparation')

  request.generate(values)

  expect(request.failure).toBeNull()
})
