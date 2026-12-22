import { userEvent, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment
const screen = within(document.body)
const user = userEvent.setup()

beforeAll(async () => {
  environment = installMobileEnv({ language: 'en' })
  localeSession.language = 'en'
  await import('../../web/mobile.mjs')
})

afterAll(() => {
  installScreenComponents().dispose()
  environment.restore()
  document.body.replaceChildren()
})

const navigation = () =>
  within(screen.getByRole('navigation', { name: 'Actions du jeu' }))
const labels = () =>
  navigation()
    .queryAllByRole('button')
    .map((button) => button.textContent)

it.each([
  ['en', 'Classic', 'Mobile view'],
  ['fr', 'Classique', 'Vue mobile'],
])(
  'leaves no game action under the mobile marketplace in %s',
  async (language, classicView, mobileView) => {
    localeSession.language = language
    sendState({ mode: 'map', turn: true }, environment)
    sendState({ mode: 'market', turn: true }, environment)
    expect(labels()).toEqual([])
    const command = environment.runtime._vcmiMobileCommand

    await user.click(screen.getByRole('button', { name: classicView }))
    expect(labels()).toEqual([mobileView, '↩ Back'])
    command.mockClear()
    await user.click(navigation().getByRole('button', { name: '↩ Back' }))
    expect(command).toHaveBeenCalledOnce()

    await user.click(navigation().getByRole('button', { name: mobileView }))
    expect(labels()).toEqual([])
    localeSession.language = 'en'
  },
)

it('leaves no game action under the mobile online lobby', async () => {
  const lobby = {
    mode: 'online-lobby',
    onlinePage: 'browser',
    onlineCanCreate: true,
    onlineAccount: 'Guest',
  }
  sendState(lobby, environment)
  expect(labels(), 'an engine without rooms keeps its own actions').toContain(
    'Create game',
  )
  environment.runtime._vcmiOnlineRoomAction = vi.fn()
  sendState(lobby, environment)
  expect(labels()).toEqual([])

  await user.click(screen.getByRole('button', { name: 'More actions' }))
  await user.click(screen.getByRole('menuitem', { name: 'Classic view' }))
  expect(labels()).toContain('Create game')
  await user.click(navigation().getByRole('button', { name: 'Mobile view' }))
  expect(labels()).toEqual([])

  sendState({ mode: 'map', turn: true }, environment)
  expect(labels()).not.toEqual([])
})

it.each(['menu', 'lobby', 'load', 'campaign'])(
  'keeps the game scene out of the %s screen and restores the same canvas',
  (mode) => {
    const label = 'Touch game scene'
    sendState({ mode: 'map', turn: true }, environment)
    const scene = screen.getByLabelText(label)
    expect(scene.isConnected).toBe(true)

    sendState({ mode }, environment)
    expect(screen.queryByLabelText(label)).toBeNull()
    expect([scene.width, scene.height]).toEqual([0, 0])
    sendState({ mode }, environment)
    expect(screen.queryByLabelText(label)).toBeNull()

    sendState({ mode: 'map', turn: true }, environment)
    expect(screen.getByLabelText(label)).toBe(scene)
  },
)

it.each(['menu', 'lobby', 'load', 'campaign'])(
  'keeps the loading artwork while the engine still reports the %s screen',
  (mode) => {
    const label = 'Touch game scene'
    sendState({ mode }, environment)
    expect(screen.queryByLabelText(label)).toBeNull()

    sendState({ mode, sessionState: 5 }, environment)
    expect(
      screen.getByRole('progressbar', { name: 'Loading adventure…' })
        .isConnected,
    ).toBe(true)
    expect(screen.getByLabelText(label).isConnected).toBe(true)

    sendState({ mode: 'map', turn: true, sessionState: 6 }, environment)
    expect(screen.getByLabelText(label).isConnected).toBe(true)
    sendState({ mode, sessionState: 0 }, environment)
  },
)
