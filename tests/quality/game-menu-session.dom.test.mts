import { screen, waitFor } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { watchState } from '../../generated/web/engine/engine-state.mjs'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { announceGameEvent } from './browser-signal-fixtures.mjs'
import {
  PLAYING,
  mountGameMenu,
  openMenuPage,
  press,
} from './game-menu-fixtures.mts'
import { setupUser } from './mobile-user-fixtures.mjs'
import type { AutosaveStatus } from '../../src/browser/autosave.mts'
import type { StoredEntries } from '../../src/browser/storage-platform.mjs'

const COMBAT = 'Finish combat before freeing up game storage.'
const MANAGE = 'Quit game and manage storage'
const WAITING: AutosaveStatus = {
  phase: 'waiting',
  lastSaved: null,
  error: undefined,
  pending: false,
  interval: 10_000,
  deferred: false,
}

function sizes(): readonly (string | null)[] {
  return screen.getAllByRole('definition').map(({ textContent }) => textContent)
}

it.each<[Partial<AutosaveStatus>, string]>([
  [{ phase: 'saved' }, 'Game saved.'],
  [{ phase: 'error', error: 'Disk full' }, 'Disk full'],
  [{ phase: 'error' }, 'Save failed.'],
  [{ phase: 'waiting' }, 'Saving is unavailable right now.'],
])('reports a requested save that ended with %j', async (result, message) => {
  const menu = mountGameMenu()
  const requested = vi.fn()

  window.addEventListener('goonk-save-now', requested, { once: true })
  menu.observe({ ...PLAYING, heroMoving: true })
  await openMenuPage()

  const save = screen.getByRole<HTMLButtonElement>('button', { name: 'Save' })

  expect(save.disabled).toBe(true)

  menu.observe(PLAYING)
  await waitFor(() => expect(save.disabled).toBe(false))
  await press('Save')

  expect(requested).toHaveBeenCalledOnce()
  expect(screen.getByText('Saving…')).toBeTruthy()

  menu.settleSave({ ...WAITING, phase: 'saving' })

  await waitFor(() => expect(save.getAttribute('aria-busy')).toBe('true'))

  expect(save.disabled).toBe(true)

  menu.settleSave({ ...WAITING, ...result })

  expect(await screen.findByText(message)).toBeTruthy()
  expect(save.getAttribute('aria-busy')).toBe('false')
})

it('keeps the save that ended while another page was shown', async () => {
  const menu = mountGameMenu()

  menu.observe(PLAYING)
  await openMenuPage('Settings')
  menu.settleSave({ ...WAITING, phase: 'saving' })
  await press('Back')

  const save = screen.getByRole<HTMLButtonElement>('button', { name: 'Save' })

  expect(save.disabled).toBe(true)

  menu.settleSave({ ...WAITING, phase: 'saved' })

  await waitFor(() => expect(save.disabled).toBe(false))

  expect(screen.queryByText('Game saved.')).toBeNull()
})

it('sends the chosen code only when the game allows it', async () => {
  const menu = mountGameMenu()
  const town = 'Apply : Build all town structures. Open or select a town.'

  menu.observe(PLAYING)
  await openMenuPage('Cheat codes')
  menu.observe({ ...PLAYING, cheatReady: true, heroName: 'Héros <Goonk>' })

  expect(await screen.findByText('Héros <Goonk>')).toBeTruthy()
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: town }).disabled,
  ).toBe(true)

  await press(town)
  await press('Apply : Unlimited movement')

  expect(menu.send).toHaveBeenCalledExactlyOnceWith(orderCodes.useCheat, 1)
  expect(screen.getByText('Code sent to the engine: vcmimove')).toBeTruthy()
})

it('measures the storage and holds its page during a battle', async () => {
  const assign = vi.fn()
  const menu = mountGameMenu({
    listFiles: vi.fn().mockResolvedValue({
      'Data/H3.lod': { length: 2048 },
      'Saves/one.vsgm1': { length: 1024 },
      'Maps/folder': { isDir: true },
    }),
  })

  menu.observe({ mode: 'battle', day: 1 })
  await openMenuPage('Game storage')

  const warning = screen.getByText(COMBAT)
  const manage = screen.getByRole<HTMLButtonElement>('button', { name: MANAGE })

  await waitFor(() => expect(sizes()).toEqual(['2 KB', '1 KB · 1 file']))

  menu.observe({ mode: 'dialog', day: 1 })
  await setupUser().hover(manage)

  expect(screen.getByText(COMBAT)).toBe(warning)
  expect(manage.disabled).toBe(true)

  menu.observe(PLAYING)

  await waitFor(() => expect(manage.disabled).toBe(false))

  expect(screen.queryByText(COMBAT)).toBeNull()

  vi.stubGlobal('location', Object.assign(new URL(location.href), { assign }))
  await press(MANAGE)

  expect(assign).toHaveBeenCalledOnce()
  expect(String(assign.mock.lastCall)).toMatch(/\/storage\.html$/u)
})

it('refuses to leave for the storage page when a battle has just begun', async () => {
  const assign = vi.fn()
  const menu = mountGameMenu()

  menu.observe(PLAYING)
  await openMenuPage('Game storage')

  const manage = screen.getByRole('button', { name: MANAGE })

  vi.stubGlobal('location', Object.assign(new URL(location.href), { assign }))
  menu.observe({ mode: 'battle', day: 1 })
  manage.click()

  expect(assign).not.toHaveBeenCalled()
})

it('reports a failed measure and never reads the files of a temporary game', async () => {
  const listFiles = vi.fn().mockRejectedValue(new Error('offline'))

  mountGameMenu({ listFiles }).observe(PLAYING)
  await openMenuPage('Game storage')

  await waitFor(() =>
    expect(sizes()).toEqual(['Size unavailable', 'Size unavailable']),
  )

  await press('Close')
  Object.assign(window.Module ?? {}, { goonkTemporaryStorage: true })
  await openMenuPage('Game storage')

  expect(screen.getByText(/^Temporary mode/u)).toBeTruthy()
  expect(screen.queryByRole('definition')).toBeNull()
  expect(listFiles).toHaveBeenCalledOnce()
})

it('ignores a measure that ends after the storage was opened again', async () => {
  const first = Promise.withResolvers<StoredEntries>()
  const second = Promise.withResolvers<StoredEntries>()
  const listFiles = vi
    .fn()
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise)

  mountGameMenu({ listFiles }).observe(PLAYING)
  await openMenuPage('Game storage')
  await press('Where can I remove it in settings?')

  expect(screen.getByRole('link', { name: 'Apple iPhone help' })).toBeTruthy()

  await press('Back')
  first.resolve({ 'Data/old.lod': { length: 1024 } })
  await press('Back')
  second.resolve({ 'Data/new.lod': { length: 2048 } })
  listFiles.mockReturnValueOnce(second.promise)
  await press('Game storage')

  await waitFor(() => expect(sizes()[0]).toBe('2 KB'))
})

it.each([
  ['granted', 'Notifications enabled.', 'true'],
  ['denied', /^Notifications off/u, 'false'],
])(
  'reports turn notifications that are %s',
  async (answer, message, chosen) => {
    async function requestPermission(): Promise<string> {
      notification.permission = answer

      return answer
    }

    const notification = { permission: 'default', requestPermission }

    vi.stubGlobal('Notification', notification)
    vi.stubGlobal('navigator', {
      userAgent: navigator.userAgent,
      serviceWorker: {},
    })
    mountGameMenu().observe(PLAYING)
    await openMenuPage('Settings')

    const alerts = screen.getByRole('switch', { name: 'Enable notifications' })

    await setupUser().click(alerts)

    expect(await screen.findByText(message)).toBeTruthy()
    expect(alerts.getAttribute('aria-checked')).toBe(chosen)
  },
)

it('ignores a notification answer that comes after the menu was closed', async () => {
  const consent = Promise.withResolvers<NotificationPermission>()
  const requestPermission = vi.fn(() => consent.promise)

  vi.stubGlobal('Notification', { permission: 'default', requestPermission })
  vi.stubGlobal('navigator', {
    userAgent: navigator.userAgent,
    serviceWorker: {},
  })
  mountGameMenu().observe(PLAYING)
  await openMenuPage('Settings')
  await setupUser().click(
    screen.getByRole('switch', { name: 'Enable notifications' }),
  )
  await press('Close')

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

  expect(requestPermission).toHaveBeenCalledOnce()

  consent.resolve('denied')
  await openMenuPage()

  expect(screen.getByRole('button', { name: 'Settings' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Back' })).toBeNull()
})

it('refuses the turn notifications that the browser does not support', async () => {
  vi.stubGlobal('Notification', undefined)
  mountGameMenu().observe(PLAYING)
  await openMenuPage('Settings')

  const alerts = screen.getByRole<HTMLButtonElement>('switch', {
    name: 'Enable notifications',
  })

  expect(alerts.disabled).toBe(true)
})

it('ignores a failed measure that ends after the storage was left', async () => {
  const sizesOfGame = Promise.withResolvers<StoredEntries>()

  mountGameMenu({
    listFiles: vi.fn().mockReturnValue(sizesOfGame.promise),
  }).observe(PLAYING)
  await openMenuPage('Game storage')
  await press('Back')
  sizesOfGame.reject(new Error('offline'))

  await waitFor(() => expect(screen.queryByText('Size unavailable')).toBeNull())

  expect(screen.getByRole('button', { name: 'Settings' })).toBeTruthy()
})

it('keeps the last known game when the engine sends an unexpected state', async () => {
  const report = vi.fn()
  const forget = watchState(mountGameMenu().observe)

  vi.stubGlobal('reportError', report)
  announceGameEvent('goonk-state', PLAYING)
  announceGameEvent('goonk-state', { ...PLAYING, day: 'soon' })
  forget()
  await openMenuPage()

  expect(report).toHaveBeenCalledOnce()
  expect(await screen.findByRole('button', { name: 'New game' })).toBeTruthy()
})
