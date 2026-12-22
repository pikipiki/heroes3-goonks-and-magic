import {
  screen,
  uninstrumentedUserEvent as userEvent,
  within,
} from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { mountGameMenu } from './game-menu-fixtures.mjs'

const label = {
  back: /^(Back|Retour)$/,
  cheats: /^(Cheat codes|Codes de triche)$/,
  close: /^(Close|Fermer)$/,
  confirm: /^(Return to main menu|Retour au menu principal)$/,
  newGame: /^(New game|Nouvelle partie)$/,
  settings: /^(Settings|Réglages)$/,
}
const map = { mode: 'map', day: 1, autosaveAllowed: true }

async function openMenu(state = map) {
  const menu = await mountGameMenu()
  const user = userEvent.setup()
  menu.sendState(state)
  const toggle = screen.getByRole('button', {
    name: /^(Game menu|Menu du jeu)$/,
  })
  await user.click(toggle)
  const dialog = within(screen.getByRole('dialog', { name: 'Heroes Goonk' }))
  const button = (name) => dialog.getByRole('button', { name })
  const missing = (name) =>
    dialog.queryByRole('button', { name, hidden: true }) === null
  return { menu, user, toggle, dialog, button, missing }
}

it('moves the focus to the title when a focused command leaves the menu', async () => {
  const { menu, user, dialog, button, missing } = await openMenu()
  const settings = button(label.settings)
  settings.focus()
  menu.sendState({ ...map, cheatsAllowed: false })
  expect(button(label.settings)).toBe(settings)
  expect(settings.matches(':focus')).toBe(true)
  expect(missing(label.cheats)).toBe(true)

  menu.sendState({ ...map, cheatsAllowed: true })
  const cheats = button(label.cheats)
  cheats.focus()
  menu.sendState({ ...map, cheatsAllowed: false })
  expect(cheats.isConnected).toBe(false)
  const title = dialog.getByRole('heading', { name: 'Heroes Goonk' })
  expect(title.matches(':focus')).toBe(true)

  await user.tab()
  expect(title.matches(':focus')).toBe(false)
  expect(title.hasAttribute('tabindex')).toBe(false)
})

it('returns the focus to the command that opened a page', async () => {
  const { user, dialog, button, missing } = await openMenu()
  const opener = button(label.settings)
  await user.click(opener)
  expect(opener.isConnected).toBe(false)
  expect(dialog.queryByRole('navigation', { hidden: true })).toBeNull()
  const title = dialog.getByRole('heading', { name: label.settings })
  expect(title.matches(':focus')).toBe(true)

  const back = button(label.back)
  await user.click(back)
  expect(back.isConnected).toBe(false)
  expect(missing(label.back)).toBe(true)
  expect(button(label.settings).matches(':focus')).toBe(true)
})

it('keeps the save receipt that arrived while its button was away', async () => {
  const { menu, user, button } = await openMenu()
  await user.click(button(label.settings))
  menu.emit('goonk-autosave-status', { phase: 'saving' })
  await user.click(button(label.back))
  const save = button('Save')
  expect(save.disabled).toBe(true)
  expect(save.getAttribute('aria-busy')).toBe('true')
  menu.emit('goonk-autosave-status', { phase: 'saved' })
  expect(save.disabled).toBe(false)
})

it('releases the open page on close and rebuilds the commands', async () => {
  const { user, toggle, dialog, button, missing } = await openMenu()
  const opener = button(label.settings)
  await user.click(opener)
  const sound = dialog.getByRole('switch', { name: /^(Sound|Son)$/ })
  await user.click(button(label.close))
  await vi.waitFor(() => expect(sound.isConnected).toBe(false))
  expect(missing(label.back)).toBe(true)
  expect(toggle.matches(':focus')).toBe(true)

  await user.click(toggle)
  expect(button(label.settings)).not.toBe(opener)
  const { setLanguage } = await import('../../web/i18n.mjs')
  setLanguage('fr')
  expect(button('Sauvegarder')).not.toBeNull()
})

it('preserves a pending request to end the game across closing and reopening', async () => {
  const { menu, user, toggle, dialog, button, missing } = await openMenu()
  await user.click(button(label.newGame))
  const first = button(label.confirm)
  await user.click(first)
  await user.click(button(label.close))
  await vi.waitFor(() => expect(first.isConnected).toBe(false))

  await user.click(toggle)
  await user.click(button(label.newGame))
  const pending = button(label.confirm)
  expect(pending).not.toBe(first)
  expect(pending.disabled).toBe(true)
  expect(pending.getAttribute('aria-busy')).toBe('true')
  expect(missing(label.back)).toBe(true)
  expect(dialog.queryByRole('navigation', { hidden: true })).toBeNull()
  menu.sendState({ mode: 'menu' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(71, 0, 0, 0, 0, 0)
})

it('ignores a notification answer received after the menu closed', async () => {
  const consent = Promise.withResolvers()
  const requestPermission = vi.fn(() => consent.promise)
  vi.stubGlobal('Notification', { permission: 'default', requestPermission })
  vi.stubGlobal('navigator', {
    userAgent: navigator.userAgent,
    serviceWorker: {},
  })
  const { user, toggle, dialog, button } = await openMenu()
  await user.click(button(label.settings))
  const notifications = dialog.getByRole('switch', {
    name: /^(Enable notifications|Activer les notifications)$/,
  })
  await user.click(notifications)
  expect(requestPermission).toHaveBeenCalledOnce()
  await user.click(button(label.close))
  await vi.waitFor(() => expect(notifications.isConnected).toBe(false))

  consent.resolve('denied')
  await vi.waitFor(() =>
    expect(
      screen.getByText(/^(Notifications off|Notifications désactivées)/),
    ).not.toBeNull(),
  )
  expect(screen.queryByRole('dialog')).toBeNull()
  await user.click(toggle)
  expect(button(label.settings)).not.toBeNull()
})
