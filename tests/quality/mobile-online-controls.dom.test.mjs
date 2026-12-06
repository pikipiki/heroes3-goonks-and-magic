import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment
let app

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  app = document.querySelector('#mobile-app')
  setElementSize(app, 390, 844)
  setElementSize(app.querySelector('#mobile-scene'), 390, 620, 48, 0)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const control = (action) =>
  app.querySelector(`.mobile-nav [data-ui="${action}"]`)

it('offers only the available creation or invitation action in English', () => {
  const lobby = { mode: 'online-lobby' }
  const command = environment.runtime._vcmiMobileCommand

  sendState({ ...lobby, onlineCanCreate: true }, environment)
  expect(control('online-create').textContent).toBe('Create game')
  expect(control('online-invitation')).toBeNull()
  command.mockClear()
  control('online-create').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(81, 0, 0, 0, 0, 0)

  sendState({ ...lobby, onlineInvitation: 'Bob & Alice' }, environment)
  expect(control('online-create')).toBeNull()
  expect(control('online-invitation').textContent).toBe(
    'Invitation from Bob & Alice',
  )
  command.mockClear()
  control('online-invitation').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(78, 0, 0, 0, 0, 0)
})

it('lets the host choose a timer and switches to saved-match controls only when available', () => {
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
  control('online-timer').click()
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
  control('begin').click()
  expect(command).not.toHaveBeenCalled()
  control('online-save').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(80, 0, 0, 0, 0, 0)
})

it.each([
  ['fr', 'Reprendre'],
  ['en', 'Resume game'],
])(
  'waits for native readiness before a host can resume an online match in %s',
  (language, resumeLabel) => {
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
    control('begin').click()
    expect(command).not.toHaveBeenCalled()

    sendState({
      ...onlineRoom,
      onlineHost: true,
      onlineCanResume: true,
      onlineSaveAvailable: true,
    })
    expect(control('begin').disabled).toBe(false)
    expect(control('online-save')).not.toBeNull()
    control('begin').click()
    expect(command).toHaveBeenCalledExactlyOnceWith(22, 0, 0, 0, 0, 0)
  },
)
