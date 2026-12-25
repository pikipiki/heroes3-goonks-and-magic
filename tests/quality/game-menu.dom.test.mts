import { screen, waitFor } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  announceDocumentReady,
  announceGameEvent,
} from './browser-signal-fixtures.mjs'
import { setupUser } from './mobile-user-fixtures.mjs'
import type { MockInstance } from 'vitest'

const MENU_BUTTON = /^(?:Menu du jeu|Game menu)$/u
const DISPLAY_INTERVAL = 250

const command = vi.fn()
const enable = vi.fn()
let listen: MockInstance<typeof window.addEventListener>

async function loadGameMenu(mobile: boolean): Promise<void> {
  vi.resetModules()
  vi.stubGlobal('goonkMobileActive', mobile)
  await import('../../generated/web/game-menu.mjs')
}

function showMobileScreen(): void {
  const viewport = document.createElement('section')
  const screenRoot = document.createElement('main')
  const brand = document.createElement('span')

  viewport.id = 'mobile-viewport'
  screenRoot.id = 'mobile-app'
  brand.className = 'mobile-brand'
  brand.textContent = 'Heroes Goonk'
  screenRoot.append(brand)
  viewport.append(screenRoot)
  document.body.replaceChildren(viewport)
}

async function closeMenu(): Promise<void> {
  if (screen.queryByRole('dialog')) {
    await setupUser().keyboard('{Escape}')
  }

  await waitFor(() =>
    expect(screen.queryByRole('dialog', { hidden: true })).toBeNull(),
  )
}

function forgetListeners(): void {
  for (const [name, listener] of listen.mock.calls) {
    window.removeEventListener(name, listener)
  }
}

beforeEach(() => {
  listen = vi.spyOn(window, 'addEventListener')
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  vi.doMock('../../work/vcmi-wasm/lib/html5/opfs-worker.js', () => ({
    opfsList: vi.fn().mockResolvedValue({}),
  }))
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({})),
  )
  vi.stubGlobal('Module', {
    _vcmiMobileCommand: command,
    _vcmiMobileEnable: enable,
  })
})

afterEach(async () => {
  await closeMenu()
  forgetListeners()
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

it('replaces the name of the game once the mobile screen exists', async () => {
  await loadGameMenu(true)

  expect(screen.queryByRole('button', { name: MENU_BUTTON })).toBeNull()

  showMobileScreen()
  announceGameEvent('goonk-mobile-mounted')
  announceGameEvent('goonk-mobile-mounted')

  const toggle = screen.getByRole('button', { name: MENU_BUTTON })

  expect(screen.queryByText('Heroes Goonk')).toBeNull()

  await setupUser().click(toggle)

  expect(await screen.findByRole('dialog')).toBeTruthy()

  announceGameEvent('goonk-state', { mode: 'map', day: 1 })
  vi.advanceTimersByTime(DISPLAY_INTERVAL)

  expect(enable).toHaveBeenCalledExactlyOnceWith(1)
})

it('waits for the page and keeps a single button when it is announced twice', async () => {
  const readyState = vi.spyOn(document, 'readyState', 'get')

  readyState.mockReturnValue('loading')
  await loadGameMenu(false)
  readyState.mockRestore()

  expect(screen.queryByRole('button', { name: MENU_BUTTON })).toBeNull()

  announceDocumentReady()
  announceDocumentReady()

  expect(screen.getByRole('button', { name: MENU_BUTTON })).toBeTruthy()
})

it('wakes the engine display until the first state and follows the saves', async () => {
  await loadGameMenu(false)
  vi.advanceTimersByTime(DISPLAY_INTERVAL)

  expect(enable).toHaveBeenCalledExactlyOnceWith(2)

  announceGameEvent('goonk-state', {
    mode: 'map',
    day: 1,
    autosaveAllowed: true,
  })
  vi.advanceTimersByTime(DISPLAY_INTERVAL)
  vi.advanceTimersByTime(DISPLAY_INTERVAL)

  expect(enable).toHaveBeenCalledTimes(2)

  await setupUser().click(screen.getByRole('button', { name: MENU_BUTTON }))
  announceGameEvent('goonk-autosave-status', { phase: 'saving' })

  expect(
    await screen.findByText(/^(?:Autosaving|Sauvegarde automatique en cours)/u),
  ).toBeTruthy()
})

it('keeps the keys of the menu away from the engine', async () => {
  const user = setupUser()
  const heard = vi.fn()

  await loadGameMenu(false)

  const toggle = screen.getByRole('button', { name: MENU_BUTTON })

  await user.click(toggle)
  await screen.findByRole('dialog')
  window.addEventListener('keydown', heard)
  await user.keyboard('a')
  await user.keyboard('{Escape}')
  window.removeEventListener('keydown', heard)

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

  expect(heard).not.toHaveBeenCalled()

  await waitFor(() => expect(document.activeElement).toBe(toggle))
})

it('opens the hosted games when another screen asks for them', async () => {
  vi.stubGlobal('goonkHostedAlerts', {
    endpoint: 'https://hosted.example.test',
    publicKey: 'AA',
  })
  await loadGameMenu(false)
  announceGameEvent('goonk-state', { mode: 'menu' })
  announceGameEvent('goonk-open-hosted-match')

  expect(
    await screen.findByRole('button', { name: /^(?:Back|Retour)$/u }),
  ).toBeTruthy()
})
