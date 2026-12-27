import { mountBrowserFixture } from './native-material-fixtures.mts'
import { screen, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { createHomeScreen } from '../../generated/web/home-screen.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { disposeMaterialRoot } from '../../web/ui/mui-runtime.mjs'
import { setupUser } from './mobile-user-fixtures.mjs'
import type { HomeScreen } from '../../src/browser/home-screen.types.mjs'

const LAUNCH = { action: orderCodes.openSavedGames, at: 0, failed: false }
const FAILED = { ...LAUNCH, failed: true }
const menu = document.createElement('nav')
const play = document.createElement('main')
const view = within(menu)
const send = vi.fn()

function openHome(): HomeScreen {
  return createHomeScreen({ menu, play, send })
}

async function press(name: string): Promise<void> {
  await setupUser().click(within(document.body).getByRole('button', { name }))
}

beforeEach(() => {
  setLanguage('fr')
  document.body.replaceChildren(menu, play)
})

afterEach(() => {
  disposeMaterialRoot(menu, false)
  delete menu.dataset['kind']
  play.replaceChildren()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('mounts once and gives the menu back to the other screens', async () => {
  const home = openHome()

  home.update('menu')

  const newGame = view.getByRole('button', { name: 'Nouvelle aventure' })

  home.update('menu')

  expect(view.getByRole('button', { name: 'Nouvelle aventure' })).toBe(newGame)

  await press('Nouvelle aventure')

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.openNewGame, 0)

  menu.dataset['kind'] = 'lobby'
  mountBrowserFixture(menu, '<button data-ui="start">Lancer</button>')

  expect(view.getAllByRole('button')).toHaveLength(1)

  home.update('connecting')

  expect(
    view.getByRole('heading', { name: 'Ouverture des options de partie' }),
  ).toBeTruthy()
})

it('removes the header that another screen moved out of its place', () => {
  const home = openHome()

  mountBrowserFixture(
    menu,
    '<div class="lobby-scroll"><header><h1>Ton aventure</h1></header></div>',
  )
  menu.prepend(view.getByRole('banner'))
  home.update('menu')

  expect(view.queryByText('Ton aventure')).toBeNull()
  expect(view.getByRole('button', { name: 'Nouvelle aventure' })).toBeTruthy()
})

it('follows the online services that the page announces', async () => {
  const home = openHome()

  home.update('menu')

  expect(view.queryByRole('button', { name: 'Multijoueur' })).toBeNull()

  vi.stubGlobal('goonkHostedAlerts', {})
  home.update('menu')
  await view.findByRole('button', { name: 'Multijoueur' })
  await press('Multijoueur')

  const opened = vi.fn()

  window.addEventListener('goonk-open-hosted-match', opened, { once: true })
  await press('Serveur dédié')

  expect(opened).toHaveBeenCalledOnce()
})

it('keeps one launch message until the engine answers', async () => {
  const home = openHome()

  home.showLaunch(null)

  expect(screen.queryByRole('status')).toBeNull()

  home.showLaunch(LAUNCH)

  const status = within(play).getByRole('status')

  home.showLaunch(FAILED)

  expect(await within(status).findByRole('button')).toBeTruthy()
  expect(within(play).getAllByRole('status')).toEqual([status])

  home.showLaunch(null)

  expect(screen.queryByRole('status')).toBeNull()
})

it('restarts the page on the screen that did not open', async () => {
  const home = openHome()

  const assign = vi.fn()

  vi.stubGlobal('location', { href: 'https://goonk.test/?mobile=1', assign })
  home.showLaunch(FAILED)

  const restart = screen.getByRole('button', {
    name: 'Redémarrer et réessayer',
  })

  await setupUser().click(restart)

  expect(assign).toHaveBeenCalledExactlyOnceWith(
    'https://goonk.test/?mobile=1&choose-save=1',
  )
})
