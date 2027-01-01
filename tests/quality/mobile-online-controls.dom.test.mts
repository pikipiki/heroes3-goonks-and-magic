import { required } from '../../src/browser/required-value.mts'
import { screen } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { sendState } from './mobile-fixtures.mts'
import { closeGame, openGame } from './mobile-game-fixtures.mts'
import { playerControls } from './mobile-user-fixtures.mts'

let environment: import('./mobile-game-fixtures.types.mts').GameFixture['env']
let actions: ReturnType<typeof playerControls>
let player: import('./mobile-game-fixtures.types.mts').GameFixture['player']

const names = {
  'online-create': /^(?:Create game|Créer)/u,
  'online-invitation': /^Invitation/u,
  'online-scenario': /^(?:Choose a scenario|Choisir)/u,
  'online-timer': /^(?:Turn timer|Minuteur|Temps)/u,
  'online-save': /^(?:Last online save|Dernière)/u,
  begin: /^(?:Start game|Resume game|Commencer|Reprendre)/u,
  back: /(?:Back|Retour|Leave|Quitter)/u,
}

beforeAll(async () => {
  const game = await openGame({
    prepare: () => (localeSession.language = 'en'),
  })

  environment = game.env
  actions = playerControls(game.navigation)
  player = game.player
})

afterAll(() => closeGame(environment))

const control = (
  action: keyof typeof names,
): ReturnType<typeof actions.findButton> => actions.findButton(names[action])

const press = (action: keyof typeof names): Promise<void> =>
  actions.press(names[action])

it('offers only the available creation or invitation action in English', async () => {
  const lobby = { mode: 'online-lobby' }
  const command = environment.runtime._vcmiMobileCommand

  sendState({ ...lobby, onlineCanCreate: true }, environment)

  const createButton = required(control('online-create'), 'createButton')

  expect(createButton.textContent).toBe('Create game')
  expect(control('online-invitation')).toBeNull()

  command.mockClear()
  await press('online-create')

  expect(command).toHaveBeenCalledExactlyOnceWith(81, 0, 0, 0, 0, 0)

  sendState({ ...lobby, onlineInvitation: 'Bob & Alice' }, environment)

  expect(control('online-create')).toBeNull()

  const invitationButton = required(
    control('online-invitation'),
    'invitationButton',
  )

  expect(invitationButton.textContent).toBe('Invitation from Bob & Alice')

  command.mockClear()
  await press('online-invitation')

  expect(command).toHaveBeenCalledExactlyOnceWith(78, 0, 0, 0, 0, 0)
})

it('lets the host choose a timer and switches to saved-match controls only when available', async () => {
  const room = {
    mode: 'online-lobby',
    onlineHost: true,
    onlineMatch: true,
    onlineRoomLimit: 2,
    selectedMap: 'Duel',
  }
  const command = environment.runtime._vcmiMobileCommand

  sendState(room, environment)

  const scenarioButton = required(control('online-scenario'), 'scenarioButton')

  expect(scenarioButton.textContent).toBe('Choose a scenario')

  const startButton = required(control('begin'), 'startButton')

  expect(startButton.textContent).toBe('Start game')

  const disabledTimer = required(control('online-timer'), 'disabledTimer')

  expect(disabledTimer.textContent).toBe('Turn timer · off')

  command.mockClear()
  await press('online-timer')

  expect(command).toHaveBeenCalledExactlyOnceWith(79, 1, 0, 0, 0, 0)

  sendState({ ...room, onlineTurnMinutes: 1 }, environment)

  const enabledTimer = required(control('online-timer'), 'enabledTimer')

  expect(enabledTimer.textContent).toBe('Turn timer · 1 min')

  sendState(
    { ...room, onlineLoading: true, onlineSaveAvailable: true },
    environment,
  )

  expect(control('online-timer')).toBeNull()
  expect(control('online-scenario')).toBeNull()

  const resumeButton = required(control('begin'), 'resumeButton')

  expect(resumeButton.textContent).toBe('Resume game')

  const pendingResume = required(control('begin'), 'pendingResume')

  expect(pendingResume.disabled).toBe(true)

  const saveButton = required(control('online-save'), 'saveButton')

  expect(saveButton.textContent).toBe('Last online save')

  command.mockClear()
  await press('begin')

  expect(command).not.toHaveBeenCalled()

  await press('online-save')

  expect(command).toHaveBeenCalledExactlyOnceWith(80, 0, 0, 0, 0, 0)
})

it.each<[typeof localeSession.language, string]>([
  ['fr', 'Reprendre'],
  ['en', 'Resume game'],
])(
  'waits for native readiness before a host can resume an online match in %s',
  async (language, resumeLabel) => {
    localeSession.language = language

    const command = environment.runtime._vcmiMobileCommand
    const onlineRoom = {
      mode: 'online-lobby',
      onlineMatch: true,
      onlineLoading: true,
      selectedMap: 'Duel',
    }

    sendState({ ...onlineRoom, onlineHost: false })

    expect(control('begin')).toBeNull()
    expect(control('online-save')).toBeNull()
    expect(control('back')).not.toBeNull()

    sendState({ ...onlineRoom, onlineHost: true, onlineCanResume: false })

    const resumeAction = required(control('begin'), 'resumeAction')

    expect(resumeAction.textContent).toContain(resumeLabel)

    const waitingAction = required(control('begin'), 'waitingAction')

    expect(waitingAction.disabled).toBe(true)
    expect(control('online-save')).toBeNull()
    expect(control('online-timer')).toBeNull()

    command.mockClear()
    await press('begin')

    expect(command).not.toHaveBeenCalled()

    sendState({
      ...onlineRoom,
      onlineHost: true,
      onlineCanResume: true,
      onlineSaveAvailable: true,
    })

    const readyAction = required(control('begin'), 'readyAction')

    expect(readyAction.disabled).toBe(false)
    expect(control('online-save')).not.toBeNull()

    await press('begin')

    expect(command).toHaveBeenCalledExactlyOnceWith(22, 0, 0, 0, 0, 0)
  },
)

it.each<[typeof localeSession.language, string, RegExp]>([
  ['fr', 'Commencer', /^Le jeu n’a pas confirmé ce scénario/u],
  ['en', 'Start game', /^The game did not confirm this scenario/u],
])(
  'tells the host in %s that a scenario was not confirmed, once the game keeps publishing the same room',
  (language, startLabel, message) => {
    localeSession.language = language
    environment.runtime._vcmiOnlineRoomAction = vi.fn()

    const suggested = {
      index: 1,
      name: 'Duel',
      path: 'maps/duel.h3m',
      width: 36,
      height: 36,
      players: 2,
      humanCastleChoices: 2,
      castleChoice: true,
    }
    const room = {
      mode: 'online-lobby',
      onlinePage: 'match',
      onlineHost: true,
      onlineRoomLimit: 2,
      onlinePlayerCount: 2,
      onlineScenarios: [suggested],
      onlineScenarioIndex: 0,
      selectedMap: 'Arena',
    }

    sendState({ mode: 'online-lobby', onlinePage: 'browser' }, environment)
    sendState(room, environment)

    const command = environment.runtime._vcmiMobileCommand

    expect(command).toHaveBeenLastCalledWith(84, 1, 0, 0, 0, 0)
    expect(player.button(startLabel).disabled).toBe(true)

    vi.advanceTimersByTime(5000)
    sendState(room, environment)

    expect(player.button(startLabel).disabled).toBe(true)
    expect(screen.queryByText(message)).toBeNull()

    vi.advanceTimersByTime(1000)
    sendState(room, environment)

    expect(player.button(startLabel).disabled).toBe(false)
    expect(screen.getByText(message)).toBeTruthy()

    delete environment.runtime._vcmiOnlineRoomAction
  },
)
