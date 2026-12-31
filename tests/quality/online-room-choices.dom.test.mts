import { required } from '../../src/browser/required-value.mts'
import { screen } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { createOnlineLobby } from '../../web/online-lobby.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { playerControls } from './mobile-user-fixtures.mts'

let command: ReturnType<typeof vi.fn<Parameters<typeof createOnlineLobby>[1]>>
let lobby: ReturnType<typeof createOnlineLobby>
let player: ReturnType<typeof playerControls>

beforeEach(() => {
  localeSession.language = 'en'

  const root = document.createElement('main')

  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)
  vi.stubGlobal('Module', { _vcmiOnlineRoomAction: vi.fn() })
  command = vi.fn()
  lobby = createOnlineLobby(root, command, vi.fn(), vi.fn())
  player = playerControls(root)
})

afterEach(() => {
  installScreenComponents().dispose()
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

const openPage = (
  onlinePage: string,
  state?: Parameters<typeof lobby.update>[0],
) => lobby.update({ mode: 'online-lobby', onlinePage, ...state })

const isPressed = (name: string) =>
  player.button(name).getAttribute('aria-pressed') === 'true'

it('creates the chosen room, then proposes the usual choices again', async () => {
  openPage('create')
  await player.press('4')
  await player.press('Public')
  await player.press('Load game')

  expect(['4', 'Public', 'Load game'].map(isPressed)).toEqual([
    true,
    true,
    true,
  ])

  await player.press('Create room')

  expect(command).toHaveBeenLastCalledWith(82, 4, 0, 1)

  openPage('browser')
  openPage('create')

  expect(['2', 'Private', 'New game'].map(isPressed)).toEqual([
    true,
    true,
    true,
  ])

  await player.press('Create room')

  expect(command).toHaveBeenLastCalledWith(82, 2, 1, 0)
})

const hostedRoom = {
  onlineHost: true,
  onlineRoomLimit: 2,
  onlineScenarioFits: true,
  onlineScenarioIndex: 3,
  selectedMap: 'Arrogance',
  onlineScenarios: [
    { index: 3, name: 'Arrogance' },
    { index: 5, name: 'Dragon Pass' },
  ],
}

it.each([
  [0, 1],
  [3, 5],
  [5, 10],
  [10, 0],
])('moves the turn timer from %i to %i minutes', async (current, next) => {
  openPage('match', { ...hostedRoom, onlineTurnMinutes: current })
  await player.press(/^Turn timer/u)

  expect(command).toHaveBeenLastCalledWith(79, next)
})

it('returns to the room when the current scenario is chosen again', async () => {
  openPage('match', hostedRoom)

  const place = () =>
    required(
      required(
        screen.getAllByRole('region').at(0),
        'room region',
      ).children.item(1),
      'room content',
    )

  place().scrollTop = 48
  await player.press('Choose a scenario')

  expect(place().scrollTop).toBe(0)

  place().scrollTop = 48
  await player.press(/^Arrogance/u)

  expect(command).not.toHaveBeenCalled()
  expect(screen.getByRole('heading', { name: 'Your room' })).toBeTruthy()

  await player.press('Choose a scenario')
  await player.press(/^Dragon Pass/u)

  expect(command).toHaveBeenCalledExactlyOnceWith(84, 5)
})
