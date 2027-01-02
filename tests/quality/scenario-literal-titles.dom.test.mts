import { screen, userEvent, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mts'

const catalogue = {
  'Livre de sorts': 'Spellbook',
  'Parcourir les cartes ›': 'Browse maps ›',
}
const titles = ['000 - Spellbook verification', '001 - Livre de sorts perdu']
const maps = titles.map((name, index) => ({ index, name, players: 2 }))
let environment: ReturnType<typeof installMobileEnv>

afterEach(() => {
  localeSession.observer?.disconnect()
  localeSession.observer = null
  installScreenComponents().dispose()
  environment.restore()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

async function openLobby() {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  environment = installMobileEnv({ language: 'fr' })
  vi.stubGlobal('CSS', { escape: String })
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request) =>
      Response.json(String(request).includes('dictionary') ? catalogue : {}),
    ),
  )
  await import('../../web/mobile.mjs')
  sendState(
    { mode: 'lobby', lobbyReady: true, maps, selectedMap: titles[0] },
    environment,
  )
}

async function findTitles(browse: RegExp, close: string) {
  await userEvent.click(await screen.findByRole('button', { name: browse }))

  const picker = within(screen.getByRole('dialog'))
  const search = picker.getByRole('searchbox')
  const found = []

  for (const title of titles) {
    await userEvent.clear(search)
    await userEvent.click(search)
    await userEvent.paste(title)
    found.push(titles.filter((candidate) => picker.queryByText(candidate)))
  }

  await userEvent.click(picker.getByRole('button', { name: close }))

  return found
}

it('shows and finds the real scenario titles in both languages', async () => {
  await openLobby()

  const alone = titles.map((title) => [title])

  expect(await findTitles(/Parcourir les cartes/u, 'Fermer')).toEqual(alone)

  const { setLanguage } = await import('../../web/i18n.mjs')

  setLanguage('en')
  sendState(
    { mode: 'lobby', lobbyReady: true, maps, selectedMap: titles[1] },
    environment,
  )

  expect(await findTitles(/Browse maps/u, 'Close')).toEqual(alone)
})
