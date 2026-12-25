import { waitForElementToBeRemoved, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { createOnlineLogin } from '../../web/online-login.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { announceGameEvent, sendLateEvent } from './browser-signal-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
  delete window.Module
})

const readyState = {
  mode: 'online-login',
  onlineHasAccount: false,
  onlineStatus: 'Ready',
  onlinePending: false,
}

function mountLogin() {
  const root = document.createElement('div')
  const play = document.createElement('div')

  play.className = 'mobile-play'
  root.append(play)
  document.body.append(root)

  const command = vi.fn()
  const calls = []
  const engine = {
    HEAPU8: new Uint8Array(256),
    _malloc: vi.fn(() => 32),
    _free: vi.fn(),
    _vcmiOnlineLogin: (...args) => calls.push(args),
  }
  const player = playerControls(play)

  const nameField = () =>
    within(play).queryByRole('textbox', {
      name: /^(?:Nom de joueur|Player name)/u,
    })

  const connect = () =>
    player.button(/^(?:Se connecter|Connexion…|Connect|Connecting…)$/u)

  const press = () => player.user.click(connect())

  const login = createOnlineLogin(root, command)

  return {
    play,
    command,
    calls,
    engine,
    player,
    nameField,
    connect,
    press,
    login,
  }
}

it('validates names before calling the engine and accepts Enter', async () => {
  const view = mountLogin()
  const { play, player, engine, login } = view

  expect(login.active).toBe(false)
  expect(play.childElementCount).toBe(0)

  announceGameEvent('goonk-language')

  localeSession.language = 'fr'
  login.update(readyState)

  expect(login.active).toBe(true)

  const input = view.nameField()
  const form = input.closest('form')

  await player.user.click(input)

  expect(view.command).not.toHaveBeenCalled()

  await player.press('Fermer')

  expect(view.command.mock.calls).toEqual([[76]])

  window.Module = engine
  await player.user.type(input, 'ab')
  await view.press()
  form.noValidate = true
  await player.user.type(input, '{Enter}')
  form.noValidate = false

  expect(engine._malloc).not.toHaveBeenCalled()

  delete window.Module
  await player.user.clear(input)
  await player.user.type(input, 'Hero1234')
  await view.press()

  expect(view.connect().disabled).toBe(false)

  window.Module = engine
  engine._malloc.mockReturnValueOnce(0)
  await view.press()

  expect(engine._malloc).toHaveBeenCalledExactlyOnceWith(9)
  expect(view.calls).toEqual([])

  await player.user.type(input, '{Enter}')

  expect(view.calls).toEqual([[32, 8]])

  const written = engine.HEAPU8.slice(32, 40)

  expect(new TextDecoder().decode(written)).toBe('Hero1234')
  expect(view.connect().disabled).toBe(true)

  await player.user.type(input, '{Enter}')
  form.requestSubmit()

  expect(view.calls).toHaveLength(1)
})

it('gives control back on a new login snapshot from WASM and keeps the typed name', async () => {
  const view = mountLogin()
  const { play, player, login } = view

  window.Module = view.engine
  localeSession.language = 'fr'
  login.update(readyState)

  const input = view.nameField()
  const form = input.closest('form')

  await player.user.type(input, 'Hero1234')
  await view.press()

  localeSession.language = 'en'
  announceGameEvent('goonk-language')
  login.update(readyState)

  const submit = view.connect()

  expect(submit.disabled).toBe(true)

  login.update({ ...readyState, onlinePending: true })

  expect(submit.disabled).toBe(true)

  login.update({ ...readyState, onlineStatus: 'Connection refused' })

  expect(await within(play).findByRole('button', { name: 'Connect' })).toBe(
    submit,
  )
  expect(submit.disabled).toBe(false)

  const status = within(play).getByRole('status')

  expect(status.textContent).toBe('Connection refused')

  login.update({ mode: 'online-login', onlineHasAccount: true })
  await waitForElementToBeRemoved(input)

  expect(view.nameField()).toBeNull()

  await view.press()

  expect(view.calls).toEqual([
    [32, 8],
    [32, 0],
  ])

  login.update({ mode: 'map' })

  expect(login.active).toBe(false)
  expect(play.childElementCount).toBe(0)

  sendLateEvent(form, 'submit')

  expect(view.calls).toHaveLength(2)

  login.update(readyState)

  expect(view.nameField()).not.toBe(input)
  expect(view.nameField().value).toBe('Hero1234')

  login.update({ mode: 'map' })
})

it('keeps the last sign in when the engine sends an incomplete one', () => {
  const report = vi.fn()
  const { play, login } = mountLogin()

  localeSession.language = 'en'
  vi.stubGlobal('reportError', report)
  login.update(readyState)
  login.update({ mode: 'online-login' })
  vi.unstubAllGlobals()

  expect(report).toHaveBeenCalled()
  expect(within(play).getByRole('status').textContent).toBe('Ready')
})
