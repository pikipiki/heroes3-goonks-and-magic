import { expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { mountGameMenu } from './game-menu-fixtures.mjs'

const back = (menu) =>
  menu.dialog().querySelector('footer [data-menu="back"]').click()

it('ignores a storage failure reported after leaving the storage page', async () => {
  let reject
  const storageList = vi.fn(
    () =>
      new Promise((resolve, fail) => {
        reject = fail
      }),
  )
  const menu = await mountGameMenu({ storageList })
  menu.sendState({ mode: 'map', day: 1 })
  menu.toggle().click()
  menu.action('storage').click()
  back(menu)
  reject(new Error('offline'))
  await vi.waitFor(() => expect(storageList).toHaveBeenCalled())
  await Promise.resolve()
  expect(menu.dialog().dataset.page).toBe('home')
  expect(menu.dialog().textContent).not.toContain('Mesure indisponible')
})

it('keeps a reopened storage page independent of the previous measurement', async () => {
  const firstMeasurement = Promise.withResolvers()
  const nextMeasurement = Promise.withResolvers()
  const storageList = vi
    .fn()
    .mockReturnValueOnce(firstMeasurement.promise)
    .mockReturnValueOnce(nextMeasurement.promise)
  const menu = await mountGameMenu({ language: 'fr', storageList })
  const gameSize = () => menu.dialog().querySelector('[data-storage-game]')
  menu.sendState({ mode: 'battle', day: 1 })
  menu.toggle().click()
  menu.action('storage').click()
  expect(menu.dialog().querySelector('.storage-combat')).not.toBeNull()
  menu.action('close').click()
  expect(menu.dialog().open).toBe(false)
  await vi.waitFor(() =>
    expect(menu.dialog().querySelector('.storage-combat')).toBeNull(),
  )

  menu.sendState({ mode: 'map', day: 1 })
  menu.toggle().click()
  menu.action('storage').click()
  await vi.waitFor(() => expect(storageList).toHaveBeenCalledTimes(2))
  const pendingText = gameSize().textContent
  firstMeasurement.resolve({ 'Data/old.lod': { length: 1024 } })
  await firstMeasurement.promise
  expect(gameSize().textContent).toBe(pendingText)
  nextMeasurement.resolve({ 'Data/current.lod': { length: 2048 } })
  await vi.waitFor(() => expect(gameSize().textContent).toContain('2'))
})

it('returns home when the open menu is toggled from the new game prompt', async () => {
  const menu = await mountGameMenu()
  menu.sendState({ mode: 'map', day: 1 })
  menu.toggle().click()
  menu.action('new-game').click()
  expect(menu.dialog().dataset.page).toBe('new-game')
  menu.toggle().click()
  expect(menu.dialog().open).toBe(true)
  expect(menu.dialog().dataset.page).toBe('home')
  menu.action('settings').click()
  expect(menu.dialog().dataset.page).toBe('settings')
  expect(menu.action('sound')).not.toBeNull()
})

it('keeps the mute chosen while the audio resume is still pending', async () => {
  let finishResume
  const resumed = new Promise((resolve) => {
    finishResume = resolve
  })
  const audioContext = { state: 'suspended', resume: () => resumed }
  const menu = await mountGameMenu({
    language: 'fr',
    engine: { SDL2: { audioContext } },
  })
  menu.sendState({ mode: 'map', audioMuted: true })
  menu.sendState({ mode: 'map', audioMuted: true })
  menu.toggle().click()
  menu.action('settings').click()
  menu.action('sound').click()
  menu.sendState({ mode: 'map', audioMuted: false })
  menu.action('sound').click()
  const status = menu.dialog().querySelector('.game-menu-status')
  expect(status.textContent).toBe('Musique et effets coupés.')
  audioContext.state = 'running'
  finishResume()
  for (let tick = 0; tick < 30; tick++) await Promise.resolve()
  expect(menu.command.mock.calls).toEqual([
    [28, 0, 0, 0, 0, 0],
    [28, 1, 0, 0, 0, 0],
  ])
  expect(menu.command).not.toHaveBeenCalledWith(28, 0, 1, 0, 0, 0)
  expect(status.textContent).toBe('Musique et effets coupés.')
})

it('reconstructs the active controls from game state after navigation and close', async () => {
  const menu = await mountGameMenu()
  const user = userEvent.setup()
  menu.sendState({ mode: 'map', day: 1, autosaveAllowed: true })
  const toggle = screen.getByRole('button', {
    name: /^(Game menu|Menu du jeu)$/,
  })
  await user.click(toggle)
  const dialog = within(screen.getByRole('dialog', { name: 'Heroes Goonk' }))
  const oldSettings = dialog.getByRole('button', {
    name: /^(Settings|Réglages)$/,
  })
  oldSettings.focus()
  menu.sendState({
    mode: 'map',
    day: 1,
    cheatsAllowed: false,
    autosaveAllowed: true,
  })
  expect(dialog.getByRole('button', { name: /^(Settings|Réglages)$/ })).toBe(
    oldSettings,
  )
  expect(oldSettings.matches(':focus')).toBe(true)
  expect(
    dialog.queryByRole('button', {
      name: /^(Cheat codes|Codes de triche)$/,
      hidden: true,
    }),
  ).toBeNull()
  menu.sendState({
    mode: 'map',
    day: 1,
    cheatsAllowed: true,
    autosaveAllowed: true,
  })
  const cheat = dialog.getByRole('button', {
    name: /^(Cheat codes|Codes de triche)$/,
  })
  cheat.focus()
  menu.sendState({
    mode: 'map',
    day: 1,
    cheatsAllowed: false,
    autosaveAllowed: true,
  })
  expect(cheat.isConnected).toBe(false)
  expect(
    dialog.getByRole('heading', { name: 'Heroes Goonk' }).matches(':focus'),
  ).toBe(true)
  await user.click(oldSettings)
  expect(oldSettings.isConnected).toBe(false)
  expect(dialog.queryByRole('navigation', { hidden: true })).toBeNull()
  expect(
    dialog
      .getByRole('heading', { name: /^(Settings|Réglages)$/ })
      .matches(':focus'),
  ).toBe(true)
  menu.emit('goonk-autosave-status', { phase: 'saving' })
  const oldBack = dialog.getByRole('button', { name: /^(Back|Retour)$/ })
  await user.click(oldBack)
  expect(oldBack.isConnected).toBe(false)
  expect(
    dialog.queryByRole('button', { name: /^(Back|Retour)$/, hidden: true }),
  ).toBeNull()
  const settings = dialog.getByRole('button', { name: /^(Settings|Réglages)$/ })
  expect(settings.matches(':focus')).toBe(true)
  const save = dialog.getByRole('button', { name: 'Save' })
  expect(save.disabled).toBe(true)
  expect(save.getAttribute('aria-busy')).toBe('true')
  menu.emit('goonk-autosave-status', { phase: 'saved' })
  expect(save.disabled).toBe(false)

  await user.click(settings)
  const sound = dialog.getByRole('switch', { name: /^(Sound|Son)$/ })
  await user.click(dialog.getByRole('button', { name: /^(Close|Fermer)$/ }))
  await vi.waitFor(() => expect(sound.isConnected).toBe(false))
  expect(
    dialog.queryByRole('button', { name: /^(Back|Retour)$/, hidden: true }),
  ).toBeNull()
  expect(toggle.matches(':focus')).toBe(true)
  await user.click(toggle)
  expect(
    dialog.getByRole('button', { name: /^(Settings|Réglages)$/ }),
  ).not.toBe(oldSettings)
  const { setLanguage } = await import('../../web/i18n.mjs')
  setLanguage('fr')
  expect(dialog.getByRole('button', { name: 'Sauvegarder' })).toBeTruthy()
})

it('preserves a pending request to end the game across closing and reopening', async () => {
  const menu = await mountGameMenu()
  const user = userEvent.setup()
  menu.sendState({ mode: 'map', day: 1 })
  const toggle = screen.getByRole('button', {
    name: /^(Game menu|Menu du jeu)$/,
  })
  await user.click(toggle)
  const dialog = within(screen.getByRole('dialog', { name: 'Heroes Goonk' }))
  await user.click(
    dialog.getByRole('button', { name: /^(New game|Nouvelle partie)$/ }),
  )
  const oldConfirm = dialog.getByRole('button', {
    name: /^(Return to main menu|Retour au menu principal)$/,
  })
  await user.click(oldConfirm)
  await user.click(dialog.getByRole('button', { name: /^(Close|Fermer)$/ }))
  await vi.waitFor(() => expect(oldConfirm.isConnected).toBe(false))
  await user.click(toggle)
  await user.click(
    dialog.getByRole('button', { name: /^(New game|Nouvelle partie)$/ }),
  )
  const confirm = dialog.getByRole('button', {
    name: /^(Return to main menu|Retour au menu principal)$/,
  })
  expect(confirm).not.toBe(oldConfirm)
  expect(confirm.disabled).toBe(true)
  expect(confirm.getAttribute('aria-busy')).toBe('true')
  expect(
    dialog.queryByRole('button', { name: /^(Back|Retour)$/, hidden: true }),
  ).toBeNull()
  expect(dialog.queryByRole('navigation', { hidden: true })).toBeNull()
  menu.sendState({ mode: 'menu' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(71, 0, 0, 0, 0, 0)
})
