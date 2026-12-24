import { screen } from 'storybook/test'
import { beforeEach, expect, it, vi } from 'vitest'
import { mountGameMenu } from './game-menu-fixtures.mjs'
import { menuPlayer } from './game-menu-pages-fixtures.mjs'

const hostedConfig = {
  endpoint: 'https://hosted.example.test',
  publicKey: 'AA',
}
const soundName = /^(?:Son|Sound)$/u
const alertsName = /notifications/iu

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

function createAudio(state) {
  const listeners = new Set()
  return {
    state,
    resume: vi.fn().mockRejectedValue(new Error('Audio requires permission')),
    addEventListener: (name, listener) => listeners.add(listener),
    removeEventListener: (name, listener) => listeners.delete(listener),
    become(next) {
      this.state = next
      for (const listener of listeners) listener()
    },
  }
}

const statuses = (player) =>
  player
    .inDialog()
    .getAllByRole('status')
    .map(({ textContent }) => textContent)

it('keeps the typed invitation code when the engine sends a new state', async () => {
  const menu = await mountGameMenu({
    hostedConfig,
    engine: { _vcmiJoinHostedMatch: vi.fn() },
  })
  const player = menuPlayer(menu)
  menu.sendState({ mode: 'menu', sessionState: 0 })
  menu.emit('goonk-open-hosted-match')
  await player.press('Join with a code')
  const field = player.inDialog().getByLabelText(/code$/u)
  await player.user.type(field, '1234')
  const typed = field.value
  expect(typed).toContain('1234')
  menu.sendState({ mode: 'menu', sessionState: 0, day: 0 })
  expect(player.inDialog().getByLabelText(/code$/u)).toBe(field)
  expect(field.value).toBe(typed)
})

it('forgets the hosted page once the player returns to the commands', async () => {
  const menu = await mountGameMenu({ hostedConfig })
  const player = menuPlayer(menu)
  menu.sendState({ mode: 'menu' })
  await player.open()
  await player.press('hosted-match')
  await player.press('back')
  await player.press('settings')
  await player.press('back')
  expect(player.page()).toBe('home')
  await player.press('hosted-match')
  expect(player.find('Join with a code')).toBeTruthy()
})

it('releases the hosted page when the player leaves it or closes the menu', async () => {
  const hosted = { dispose: vi.fn(), back: () => false, activate: () => false }
  vi.doMock('../../web/hosted-turn-notifications.mjs', () => ({
    mountHostedTurnNotifications: () => hosted,
    requestedHostedMatch: () => null,
  }))
  const menu = await mountGameMenu({ hostedConfig })
  vi.doUnmock('../../web/hosted-turn-notifications.mjs')
  const player = menuPlayer(menu)
  menu.sendState({ mode: 'menu' })
  await player.open()
  await player.press('hosted-match')
  menu.sendState({ mode: 'menu' })
  expect(hosted.dispose).not.toHaveBeenCalled()
  await player.press('back')
  expect(hosted.dispose).toHaveBeenCalledOnce()
  await player.press('hosted-match')
  await player.press('close')
  await vi.waitFor(() => expect(hosted.dispose).toHaveBeenCalledTimes(2))
})

it.each([
  ['en', 'Saving…'],
  ['fr', 'Sauvegarde en cours…'],
])('announces a requested save in %s', async (language, message) => {
  const menu = await mountGameMenu({ language })
  const player = menuPlayer(menu)
  menu.sendState({ mode: 'map', day: 1, autosaveAllowed: true })
  await player.open()
  await player.press('save')
  expect(player.status()).toBe(message)
})

it('announces a sound request and follows the browser audio state', async () => {
  const audioContext = createAudio('suspended')
  const menu = await mountGameMenu({
    language: 'fr',
    engine: { SDL2: { audioContext } },
  })
  const player = menuPlayer(menu)
  menu.sendState({ mode: 'map', day: 1, audioMuted: false })
  await player.open()
  await player.press('settings')
  expect(statuses(player).join(' ')).toContain('Audio en pause')
  audioContext.become('running')
  expect(statuses(player).join(' ')).not.toContain('Audio en pause')

  const sound = player.inDialog().getByRole('switch', { name: soundName })
  await player.user.click(sound)
  expect(player.status()).toBe('Musique et effets coupés.')
  menu.sendState({ mode: 'map', day: 1, audioMuted: true })
  const resumed = Promise.withResolvers()
  audioContext.state = 'suspended'
  audioContext.resume.mockReturnValue(resumed.promise)
  await player.user.click(sound)
  expect(player.status()).toBe('Son demandé : reprise de l’audio…')
  audioContext.state = 'running'
  resumed.resolve()
  await vi.waitFor(() => expect(player.status()).toBe('Son réactivé.'))
})

it('refuses turn notifications that the browser does not support', async () => {
  vi.stubGlobal('Notification', undefined)
  const menu = await mountGameMenu()
  const player = menuPlayer(menu)
  menu.sendState({ mode: 'map', day: 1 })
  await player.open()
  await player.press('settings')
  const alerts = player.inDialog().getByRole('switch', { name: alertsName })
  expect(alerts.disabled).toBe(true)
})

it('removes the waiting notice as soon as the turn returns', async () => {
  const menu = await mountGameMenu()
  const waiting = { mode: 'map', day: 1, onlineGame: true, turn: false }
  const notice = () => screen.queryByText(/^Waiting for the other player/u)
  menu.sendState(waiting)
  expect(notice()).toBeTruthy()
  menu.sendState({ ...waiting, turn: true })
  expect(notice()).toBeNull()
  expect(screen.queryByRole('status')).toBeNull()
  menu.sendState(waiting)
  expect(notice()).toBeTruthy()
})
