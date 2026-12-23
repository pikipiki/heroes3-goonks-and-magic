import { afterAll, beforeAll, expect, it } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { sendState } from './mobile-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

let environment
let actions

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
})

afterAll(() => closeGame(environment))

const control = (action) => actions.findButton(names[action])
const press = (action) => actions.press(names[action])

it('offers only the available creation or invitation action in English', async () => {
  const lobby = { mode: 'online-lobby' }
  const command = environment.runtime._vcmiMobileCommand

  sendState({ ...lobby, onlineCanCreate: true }, environment)
  expect(control('online-create').textContent).toBe('Create game')
  expect(control('online-invitation')).toBeNull()
  command.mockClear()
  await press('online-create')
  expect(command).toHaveBeenCalledExactlyOnceWith(81, 0, 0, 0, 0, 0)

  sendState({ ...lobby, onlineInvitation: 'Bob & Alice' }, environment)
  expect(control('online-create')).toBeNull()
  expect(control('online-invitation').textContent).toBe(
    'Invitation from Bob & Alice',
  )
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
  expect(control('online-scenario').textContent).toBe('Choose a scenario')
  expect(control('begin').textContent).toBe('Start game')
  expect(control('online-timer').textContent).toBe('Turn timer · off')
  command.mockClear()
  await press('online-timer')
  expect(command).toHaveBeenCalledExactlyOnceWith(79, 1, 0, 0, 0, 0)
  sendState({ ...room, onlineTurnMinutes: 1 }, environment)
  expect(control('online-timer').textContent).toBe('Turn timer · 1 min')

  sendState(
    { ...room, onlineLoading: true, onlineSaveAvailable: true },
    environment,
  )
  expect(control('online-timer')).toBeNull()
  expect(control('online-scenario')).toBeNull()
  expect(control('begin').textContent).toBe('Resume game')
  expect(control('begin').disabled).toBe(true)
  expect(control('online-save').textContent).toBe('Last online save')
  command.mockClear()
  await press('begin')
  expect(command).not.toHaveBeenCalled()
  await press('online-save')
  expect(command).toHaveBeenCalledExactlyOnceWith(80, 0, 0, 0, 0, 0)
})

it.each([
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
    expect(control('begin').textContent).toContain(resumeLabel)
    expect(control('begin').disabled).toBe(true)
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
    expect(control('begin').disabled).toBe(false)
    expect(control('online-save')).not.toBeNull()
    await press('begin')
    expect(command).toHaveBeenCalledExactlyOnceWith(22, 0, 0, 0, 0, 0)
  },
)
