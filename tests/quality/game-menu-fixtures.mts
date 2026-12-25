import { screen } from 'storybook/test'
import { afterEach, vi } from 'vitest'
import { createGameMenuScreen } from '../../generated/web/game-menu-screen.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { disposeMaterialRoot } from '../../web/ui/mui-runtime.mjs'
import { setupUser } from './mobile-user-fixtures.mjs'
import type { Mock } from 'vitest'
import type { SendOrder } from '../../src/browser/engine/order-codes.mts'
import type { GameMenuScreen } from '../../src/browser/game-menu-screen.types.mjs'
import type { ListFiles } from '../../src/browser/menu-storage.types.mjs'

interface MenuOptions {
  readonly language?: 'en' | 'fr'
  readonly mobile?: boolean
  readonly hosted?: object
  readonly requestedMatch?: string
  readonly engine?: object
  readonly listFiles?: ListFiles
}

interface MountedMenu extends GameMenuScreen {
  readonly send: Mock<SendOrder>
}

export const HOSTED_GAMES = {
  endpoint: 'https://hosted.example.test',
  publicKey: 'AA',
}

export const PLAYING = {
  mode: 'map',
  day: 1,
  autosaveAllowed: true,
  cheatsAllowed: true,
}

const host = document.createElement('div')
const toggle = document.createElement('button')

async function emptyReply(): Promise<Response> {
  return Response.json({})
}

export function mountGameMenu({
  language = 'en',
  mobile = false,
  hosted,
  requestedMatch,
  engine = {},
  listFiles = async () => ({}),
}: MenuOptions = {}): MountedMenu {
  const send = vi.fn<SendOrder>()

  vi.stubGlobal('goonkMobileActive', mobile)
  vi.stubGlobal('goonkHostedAlerts', hosted)
  vi.stubGlobal('fetch', vi.fn(emptyReply))
  vi.stubGlobal('Module', { _vcmiMobileCommand: vi.fn(), ...engine })
  Object.assign(Element.prototype, { scrollIntoView: vi.fn() })
  history.replaceState(
    null,
    '',
    requestedMatch ? `/?match=${requestedMatch}` : '/',
  )
  setLanguage(language)
  toggle.textContent = 'Game menu'
  document.body.replaceChildren(toggle, host)

  const menu = createGameMenuScreen({
    host,
    root: document.body,
    toggle,
    send,
    listFiles,
  })

  toggle.onclick = menu.openHome

  return { ...menu, send }
}

export async function press(name: RegExp | string): Promise<void> {
  await setupUser().click(await screen.findByRole('button', { name }))
}

export async function openMenuPage(name?: RegExp | string): Promise<void> {
  await press('Game menu')

  if (name) {
    await press(name)
  }
}

afterEach(() => {
  disposeMaterialRoot(host, false)
  document.body.replaceChildren()
  localStorage.clear()
  history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
