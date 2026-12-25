import { screen, waitFor } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'
import {
  PLAYING,
  mountGameMenu,
  openMenuPage,
  press,
} from './game-menu-fixtures.mts'
import { setupUser } from './mobile-user-fixtures.mjs'

const CONFIRM = 'Return to main menu'

it('moves the focus to the title when a focused command leaves the menu', async () => {
  const menu = mountGameMenu()

  menu.observe(PLAYING)
  await openMenuPage()

  const settings = screen.getByRole('button', { name: 'Settings' })

  settings.focus()
  menu.observe({ ...PLAYING, cheatsAllowed: false })

  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Cheat codes' })).toBeNull(),
  )

  expect(document.activeElement).toBe(settings)

  menu.observe(PLAYING)

  const cheats = await screen.findByRole('button', { name: 'Cheat codes' })
  const title = screen.getByRole('heading', { name: 'Heroes Goonk' })

  cheats.focus()
  menu.observe({ ...PLAYING, cheatsAllowed: false })

  await waitFor(() => expect(document.activeElement).toBe(title))

  await setupUser().tab()

  expect(document.activeElement).not.toBe(title)
  expect(title.hasAttribute('tabindex')).toBe(false)
})

it('returns the focus to the command that opened a page', async () => {
  mountGameMenu().observe(PLAYING)
  await openMenuPage('Settings')

  expect(screen.queryByRole('navigation')).toBeNull()
  expect(document.activeElement).toBe(
    screen.getByRole('heading', { level: 2, name: 'Settings' }),
  )
  expect(screen.getAllByRole('button', { name: 'Back' })).toHaveLength(1)

  await press('Back')

  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Settings' }),
  )

  await press('Game storage')
  await press('Where can I remove it in settings?')

  expect(document.activeElement).toBe(
    screen.getByRole('heading', { name: 'Storage help' }),
  )

  await press('Back')

  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Where can I remove it in settings?' }),
  )
})

it('gives the focus back to its opener after the cross and after Escape', async () => {
  mountGameMenu().observe(PLAYING)
  await openMenuPage('Settings')
  await press('Close')

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

  const toggle = screen.getByRole('button', { name: 'Game menu' })

  await waitFor(() => expect(document.activeElement).toBe(toggle))

  await openMenuPage()

  expect(
    screen.getByRole('heading', { level: 2, name: 'Heroes Goonk' }),
  ).toBeTruthy()

  await setupUser().keyboard('{Escape}')

  await waitFor(() => expect(document.activeElement).toBe(toggle))

  expect(screen.queryByRole('dialog')).toBeNull()
})

it('follows the language while the commands are shown', async () => {
  mountGameMenu().observe(PLAYING)
  await openMenuPage()
  setLanguage('fr')

  expect(
    await screen.findByRole('button', { name: 'Sauvegarder' }),
  ).toBeTruthy()
})

it('keeps the request to leave the game until the engine confirms it', async () => {
  const menu = mountGameMenu()

  menu.observe(PLAYING)
  await openMenuPage('New game')

  expect(screen.queryByRole('button', { name: 'Back' })).toBeNull()

  await press(CONFIRM)

  const confirm = screen.getByRole<HTMLButtonElement>('button', {
    name: CONFIRM,
  })

  expect(menu.send).toHaveBeenCalledExactlyOnceWith(orderCodes.leaveGame)
  expect(confirm.disabled).toBe(true)
  expect(confirm.getAttribute('aria-busy')).toBe('true')

  await press('Close')
  await openMenuPage('New game')

  const pending = screen.getByRole<HTMLButtonElement>('button', {
    name: CONFIRM,
  })

  expect(pending.disabled).toBe(true)

  menu.observe(PLAYING)

  expect(screen.getByRole('dialog')).toBeTruthy()

  menu.observe({ mode: 'menu' })

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

  expect(menu.send).toHaveBeenCalledOnce()

  await openMenuPage()

  expect(screen.queryByRole('button', { name: 'New game' })).toBeNull()
})

it('keeps the new game prompt usable until the engine can receive it', async () => {
  const menu = mountGameMenu({ engine: { _vcmiMobileCommand: undefined } })

  menu.observe(PLAYING)
  await openMenuPage('New game')
  await press(CONFIRM)

  vi.stubGlobal('Module', { _vcmiMobileCommand: vi.fn() })
  menu.observe({ mode: 'map' })
  await press(CONFIRM)

  expect(menu.send).not.toHaveBeenCalled()

  menu.observe(PLAYING)
  await press(CONFIRM)

  expect(menu.send).toHaveBeenCalledExactlyOnceWith(orderCodes.leaveGame)
})

it('returns home when the menu is asked for again', async () => {
  const menu = mountGameMenu()

  menu.observe(PLAYING)
  await openMenuPage('New game')
  menu.openHome()

  expect(await screen.findByRole('button', { name: 'Settings' })).toBeTruthy()
  expect(screen.getByRole('dialog')).toBeTruthy()
})

it('opens again while it is still closing', async () => {
  const menu = mountGameMenu()

  menu.observe(PLAYING)
  await openMenuPage('Settings')
  await press('Close')
  menu.openHome()

  expect(await screen.findByRole('button', { name: 'Settings' })).toBeTruthy()

  await press('Close')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
})

it('leaves the focus alone when another window hides the menu button', async () => {
  const menu = mountGameMenu()
  const toggle = screen.getByRole('button', { name: 'Game menu' })

  toggle.setAttribute('aria-hidden', 'true')
  menu.observe(PLAYING)
  menu.openHome()

  expect(document.activeElement).not.toBe(toggle)
  expect(await screen.findByRole('button', { name: 'Settings' })).toBeTruthy()
})
