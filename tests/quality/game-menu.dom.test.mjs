import { expect, it, vi } from 'vitest'
import { mountGameMenu } from './game-menu-fixtures.mjs'

it('waits for the mobile shell and restores the opener when the menu closes', async () => {
  const menu = await mountGameMenu({ mobile: true, waitForMobile: true })
  expect(menu.toggle()).toBeNull()
  menu.mountMobile()
  const toggle = menu.toggle()
  const dialog = menu.dialog()
  expect(toggle.closest('#mobile-app header')).not.toBeNull()
  expect(dialog.parentElement.id).toBe('mobile-viewport')
  expect(document.querySelector('.mobile-brand')).toBeNull()
  window.dispatchEvent(new Event('goonk-mobile-mounted'))
  expect(document.querySelectorAll('#game-menu-toggle')).toHaveLength(1)

  toggle.focus()
  toggle.click()
  expect(dialog.open).toBe(true)
  expect(dialog.closest('.MuiDialog-root')).not.toBeNull()
  expect(dialog.contains(document.activeElement)).toBe(true)
  menu.action('close').click()
  expect(dialog.open).toBe(false)
  expect(document.activeElement).toBe(toggle)
})

it('closes the desktop menu on Escape and restores the opener', async () => {
  const menu = await mountGameMenu()
  const toggle = menu.toggle()
  const dialog = menu.dialog()
  expect(toggle.parentElement).toBe(document.body)
  toggle.focus()
  toggle.click()
  expect(dialog.open).toBe(true)
  const escapedKeys = vi.fn()
  document.body.addEventListener('keydown', escapedKeys)
  dialog.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
  )
  expect(escapedKeys).not.toHaveBeenCalled()
  document.body.removeEventListener('keydown', escapedKeys)
  dialog.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
  )
  expect(dialog.open).toBe(false)
  toggle.click()
  document.activeElement.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    }),
  )
  expect(dialog.open).toBe(false)
  expect(document.activeElement).toBe(toggle)
})

it('waits for the document and retains a single menu when mounting repeats', async () => {
  const menu = await mountGameMenu({ waitForDocument: true })
  expect(menu.toggle()).toBeNull()
  document.dispatchEvent(new Event('DOMContentLoaded'))
  const toggle = menu.toggle()
  expect(toggle).not.toBeNull()
  document.dispatchEvent(new Event('DOMContentLoaded'))
  expect(menu.toggle()).toBe(toggle)
  expect(document.querySelectorAll('#game-menu')).toHaveLength(1)
})

it.each([
  ['fr', 'Tour de l’autre joueur…'],
  ['en', 'Waiting for the other player’s turn…'],
])(
  'reports when another player is taking a turn and enables the engine bridge in %s',
  async (language, message) => {
    const menu = await mountGameMenu({ language })
    expect(document.querySelector('.desktop-online-turn')).toBeNull()
    const enable = window.Module._vcmiMobileEnable
    delete window.Module._vcmiMobileEnable
    await vi.advanceTimersByTimeAsync(250)
    expect(menu.enable).not.toHaveBeenCalled()
    window.Module._vcmiMobileEnable = enable
    await vi.advanceTimersByTimeAsync(250)
    expect(menu.enable).toHaveBeenCalledWith(2)
    menu.sendState({ mode: 'map', onlineGame: true, turn: false })
    const notice = document.querySelector('.desktop-online-turn')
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
    expect(document.querySelector('.desktop-online-turn')).toBeNull()
    await vi.advanceTimersByTimeAsync(750)
    expect(menu.enable).toHaveBeenCalledTimes(2)
  },
)

it('sends one request to return to the main menu and waits for native confirmation', async () => {
  const menu = await mountGameMenu({ mobile: true })
  menu.sendState({ mode: 'map', day: 1 })
  menu.toggle().click()
  menu.action('new-game').click()
  expect(menu.dialog().dataset.page).toBe('new-game')
  const confirm = menu.action('confirm-new-game')
  confirm.click()
  confirm.click()
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(71, 0, 0, 0, 0, 0)
  expect(confirm.disabled).toBe(true)
  expect(confirm.getAttribute('aria-busy')).toBe('true')

  await vi.advanceTimersByTimeAsync(250)
  expect(menu.enable).toHaveBeenCalledExactlyOnceWith(1)
  menu.sendState({ mode: 'map', day: 1 })
  expect(menu.dialog().open).toBe(true)
  menu.sendState({ mode: 'menu' })
  expect(menu.dialog().open).toBe(false)
  menu.toggle().click()
  expect(menu.dialog().dataset.page).toBe('home')
  expect(menu.action('new-game').hidden).toBe(true)
})

it('waits for the native command bridge before confirming a return to the main menu', async () => {
  const menu = await mountGameMenu()
  menu.sendState({ mode: 'map', day: 1 })
  menu.toggle().click()
  menu.action('new-game').click()
  const confirm = menu.action('confirm-new-game')
  const sendCommand = window.Module._vcmiMobileCommand
  delete window.Module._vcmiMobileCommand
  confirm.click()
  expect(confirm.disabled).toBe(false)
  expect(menu.command).not.toHaveBeenCalled()
  window.Module._vcmiMobileCommand = sendCommand
  confirm.click()
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(71, 0, 0, 0, 0, 0)
})
