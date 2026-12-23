import { screen, within } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { mountGameMenu } from './game-menu-fixtures.mjs'
import {
  announceDialogClosed,
  announceDocumentReady,
  announceGameEvent,
} from './browser-signal-fixtures.mjs'
import {
  menuButton,
  menuPlayer,
  openMenuPage,
} from './game-menu-player-fixtures.mjs'

const newGameName = /^(?:New game|Nouvelle partie)$/u
const confirmName = 'Return to main menu'

it('waits for the mobile shell and restores the opener when the menu closes', async () => {
  const menu = await mountGameMenu({ mobile: true, waitForMobile: true })
  expect(menuButton()).toBeNull()
  menu.mountMobile()
  const toggle = menuButton()
  const dialog = menu.dialog()
  expect(toggle.closest('#mobile-app header')).not.toBeNull()
  expect(dialog.parentElement.id).toBe('mobile-viewport')
  expect(
    within(toggle.closest('header')).queryByText('Heroes Goonk'),
  ).toBeNull()
  announceGameEvent('goonk-mobile-mounted')
  expect(screen.getAllByRole('button', { name: 'Menu du jeu' })).toHaveLength(1)

  await menuPlayer.user.click(toggle)
  expect(dialog.open).toBe(true)
  expect(dialog.closest('.MuiDialog-root')).not.toBeNull()
  expect(dialog.contains(document.activeElement)).toBe(true)
  await menuPlayer.press('Close')
  expect(dialog.open).toBe(false)
  expect(document.activeElement).toBe(toggle)
})

it('closes the desktop menu on Escape and restores the opener', async () => {
  const menu = await mountGameMenu()
  const toggle = menuButton()
  const dialog = menu.dialog()
  expect(toggle.parentElement).toBe(document.body)
  await menuPlayer.user.click(toggle)
  expect(dialog.open).toBe(true)
  const escapedKeys = vi.fn()
  document.body.addEventListener('keydown', escapedKeys)
  expect(dialog.contains(document.activeElement)).toBe(true)
  await menuPlayer.user.keyboard('a')
  expect(escapedKeys).not.toHaveBeenCalled()
  document.body.removeEventListener('keydown', escapedKeys)
  await menuPlayer.user.keyboard('{Escape}')
  expect(dialog.open).toBe(false)
  expect(document.activeElement).toBe(toggle)
  await menuPlayer.pressKey(toggle)
  expect(dialog.open).toBe(true)
  const openControls = within(dialog).getAllByRole('button')
  announceDialogClosed(dialog)
  expect(within(dialog).getAllByRole('button')).toEqual(openControls)
  await menuPlayer.user.keyboard('{Escape}')
  expect(dialog.open).toBe(false)
  expect(document.activeElement).toBe(toggle)
})

it('waits for the document and retains a single menu when mounting repeats', async () => {
  const menu = await mountGameMenu({ waitForDocument: true })
  expect(menuButton()).toBeNull()
  announceDocumentReady()
  const toggle = menuButton()
  expect(toggle).not.toBeNull()
  announceDocumentReady()
  expect(menuButton()).toBe(toggle)
  expect(screen.getAllByRole('dialog', { hidden: true })).toHaveLength(1)
})

it.each([
  ['fr', 'Tour de l’autre joueur…'],
  ['en', 'Waiting for the other player’s turn…'],
])(
  'reports when another player is taking a turn and enables the engine bridge in %s',
  async (language, message) => {
    const menu = await mountGameMenu({ language })
    expect(screen.queryByText(message)).toBeNull()
    const enable = window.Module._vcmiMobileEnable
    delete window.Module._vcmiMobileEnable
    await vi.advanceTimersByTimeAsync(250)
    expect(menu.enable).not.toHaveBeenCalled()
    window.Module._vcmiMobileEnable = enable
    await vi.advanceTimersByTimeAsync(250)
    expect(menu.enable).toHaveBeenCalledWith(2)
    menu.sendState({ mode: 'map', onlineGame: true, turn: false })
    const notice = screen.getByText(message)
    expect(notice.getAttribute('role')).toBe('status')
    expect(notice.textContent).toBe(message)
    const announcement = notice.firstChild
    menu.sendState({ mode: 'map', onlineGame: true, turn: false })
    expect(notice.firstChild).toBe(announcement)
    expect(window.goonkGameMenuState).toMatchObject({
      muted: false,
      ready: true,
    })
    menu.sendState({ mode: 'map', onlineGame: true, turn: true })
    expect(screen.queryByText(message)).toBeNull()
    await vi.advanceTimersByTimeAsync(750)
    expect(menu.enable).toHaveBeenCalledTimes(2)
  },
)

it('sends one request to return to the main menu and waits for native confirmation', async () => {
  const menu = await mountGameMenu({ mobile: true })
  menu.sendState({ mode: 'map', day: 1 })
  await openMenuPage(newGameName)
  expect(menu.dialog().dataset.page).toBe('new-game')
  const confirm = menuPlayer.button(confirmName)
  await menuPlayer.user.click(confirm)
  await menuPlayer.user.click(confirm)
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(71, 0, 0, 0, 0, 0)
  expect(confirm.disabled).toBe(true)
  expect(confirm.getAttribute('aria-busy')).toBe('true')

  await vi.advanceTimersByTimeAsync(250)
  expect(menu.enable).toHaveBeenCalledExactlyOnceWith(1)
  menu.sendState({ mode: 'map', day: 1 })
  expect(menu.dialog().open).toBe(true)
  menu.sendState({ mode: 'menu' })
  expect(menu.dialog().open).toBe(false)
  await openMenuPage()
  expect(menu.dialog().dataset.page).toBe('home')
  expect(menuPlayer.findButton(newGameName)).toBeNull()
})

it('waits for the native command bridge before confirming a return to the main menu', async () => {
  const menu = await mountGameMenu()
  menu.sendState({ mode: 'map', day: 1 })
  await openMenuPage(newGameName)
  const confirm = menuPlayer.button(confirmName)
  const sendCommand = window.Module._vcmiMobileCommand
  delete window.Module._vcmiMobileCommand
  await menuPlayer.user.click(confirm)
  expect(confirm.disabled).toBe(false)
  expect(menu.command).not.toHaveBeenCalled()
  window.Module._vcmiMobileCommand = sendCommand
  await menuPlayer.user.click(confirm)
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(71, 0, 0, 0, 0, 0)
})
