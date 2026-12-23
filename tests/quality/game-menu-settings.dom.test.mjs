import { screen, within } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { mountGameMenu } from './game-menu-fixtures.mjs'
import {
  gameMenuDialog,
  menuPlayer,
  openMenuPage,
} from './game-menu-player-fixtures.mjs'
import { chooseOption, materialField } from './mobile-user-fixtures.mjs'

const settingsName = /^(?:Réglages|Settings)$/u
const openSettings = () => openMenuPage(settingsName)
const choice = (name) => screen.getByRole('checkbox', { name })
const toggle = (name) => menuPlayer.user.click(choice(name))
const choose = async (field, option) =>
  chooseOption(await materialField(field), option)
const saveAction = () => menuPlayer.findButton(/^(?:Save|Sauvegarder)$/u)
const soundSwitch = () =>
  screen.getByRole('switch', { name: /^(?:Son|Sound)$/u })
const speedName = 'Vitesse de marche des héros'
const hideEnemyName = /ennemi/u
const statusTexts = () =>
  gameMenuDialog()
    .getAllByRole('status')
    .map((status) => status.textContent)
const expectStatus = (message) =>
  expect(statusTexts()).toContainEqual(expect.stringContaining(message))

it('preserves application preferences and translates the save action when language changes', async () => {
  const menu = await mountGameMenu({ language: 'en' })
  menu.sendState({ mode: 'map', day: 1, autosaveAllowed: true })
  await openSettings()
  const dialog = menu.dialog()
  expect(dialog.dataset.page).toBe('settings')
  const header = within(gameMenuDialog().getByRole('banner'))
  expect(header.queryByRole('button', { name: 'Back' })).toBeNull()
  expect(
    gameMenuDialog().getAllByRole('button', { name: 'Back' }),
  ).toHaveLength(1)

  await toggle('One-click movement')
  await toggle('One-click troop movement')
  await toggle('One-click spell selection')
  await toggle('Casualty and healing estimates')
  await choose('Battlefield', 'Vertical view')
  await choose('Language', 'French')
  expect(localStorage.getItem('heroes-goonk.map-two-clicks')).toBe('true')
  expect(localStorage.getItem('heroes-goonk.battle-one-click')).toBe('true')
  expect(localStorage.getItem('heroes-goonk.spell-one-click')).toBe('true')
  expect(localStorage.getItem('heroes-goonk.battle-loss-estimates')).toBe(
    'false',
  )
  expect(localStorage.getItem('heroes-goonk.default-battle-view')).toBe(
    'vertical',
  )
  expect(saveAction()).toBeNull()
  await menuPlayer.press('Retour')
  expect(saveAction().textContent).toBe('Sauvegarder')
  await menuPlayer.press('Réglages')
  expect(choice('Déplacement en un clic').checked).toBe(false)
  expect((await materialField('Champ de bataille')).textContent).toBe(
    'Vue verticale',
  )
  expect((await materialField('Langue')).textContent).toBe('Français')
  await choose('Langue', 'English')
  expect(saveAction()).toBeNull()
  await menuPlayer.press('Back')
  expect(saveAction().textContent).toBe('Save')
})

it('waits for movement settings and sends the selected preferences to the engine', async () => {
  const menu = await mountGameMenu({ language: 'fr' })
  await openSettings()
  const dialog = menu.dialog()
  expect(choice(hideEnemyName).disabled).toBe(true)
  expectStatus('Chargement')
  menu.sendState({
    mode: 'map',
    mapSettings: { moveTime: 150, enemyMoveTime: 150 },
  })
  expect(choice(hideEnemyName).disabled).toBe(false)
  const speed = await materialField(speedName)
  speed.focus()
  menu.sendState({
    mode: 'map',
    mapSettings: { moveTime: 50, enemyMoveTime: 50 },
  })
  expect(speed.textContent).toBe('Normale')
  await menuPlayer.user.tab()
  menu.sendState({
    mode: 'map',
    mapSettings: { moveTime: 50, enemyMoveTime: 50 },
  })
  expect(speed.textContent).toBe('Très rapide')
  await choose(speedName, 'Instantanée')
  expect(menu.command).toHaveBeenLastCalledWith(46, 0, 0, 0, 0, 0)
  expect(dialog.textContent).toContain('instantanée')
  expectStatus('Application')
  await toggle(hideEnemyName)
  expect(menu.command).toHaveBeenLastCalledWith(46, 0, 1, 0, 0, 0)
  expect(dialog.textContent).toContain('sans animation')
  menu.sendState({
    mode: 'map',
    mapSettings: { moveTime: 0, enemyMoveTime: -1 },
  })
  expectStatus('conservés')
  expect(JSON.parse(localStorage.getItem('heroes-goonk.map-settings'))).toEqual(
    {
      moveTime: 0,
      hideEnemyMoves: true,
    },
  )
})

it('sends the battle speed to the engine and keeps it for later games', async () => {
  const menu = await mountGameMenu({ language: 'fr' })
  await openSettings()
  const speed = await materialField('Vitesse des combats')
  expect(speed.getAttribute('aria-disabled')).toBe('true')
  menu.sendState({ mode: 'battle', battleSpeed: 2 })
  expect(speed.textContent).toBe('Normale')
  speed.focus()
  menu.sendState({ mode: 'battle', battleSpeed: 1 })
  expect(speed.textContent).toBe('Normale')
  await choose('Vitesse des combats', 'Rapide')
  expect(menu.command).toHaveBeenLastCalledWith(125, 3, 0, 0, 0, 0)
  expect(localStorage.getItem('heroes-goonk.battle-speed')).toBe('3')
  expectStatus('Vitesse des combats mise à jour.')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Storage is full', 'QuotaExceededError')
  })
  await choose('Vitesse des combats', 'Lente')
  expect(menu.command).toHaveBeenLastCalledWith(125, 1, 0, 0, 0, 0)
  expectStatus('Réglages appliqués pour cette session.')
})

it('applies movement settings for the session when browser storage is unavailable', async () => {
  const menu = await mountGameMenu({ language: 'fr' })
  menu.sendState({
    mode: 'map',
    mapSettings: { moveTime: 150, enemyMoveTime: 150 },
  })
  await openSettings()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Storage is full', 'QuotaExceededError')
  })
  const dialog = menu.dialog()
  await toggle(hideEnemyName)
  expect(menu.command).toHaveBeenLastCalledWith(46, 150, 1, 0, 0, 0)
  expectStatus('Réglages appliqués pour cette session.')
  expect(localStorage.getItem('heroes-goonk.map-settings')).toBeNull()
})

it('applies saved mute on initialization and waits for acknowledgement before restoring audio', async () => {
  localStorage.setItem('heroes-goonk.audio-muted', 'true')
  const audioContext = { state: 'running' }
  const menu = await mountGameMenu({
    language: 'fr',
    engine: { SDL2: { audioContext } },
  })
  await openSettings()
  const sound = soundSwitch()
  expect(sound.disabled).toBe(true)
  menu.sendState({ mode: 'map', audioMuted: false })
  expect(menu.command).toHaveBeenLastCalledWith(28, 1, 0, 0, 0, 0)
  expect(sound.getAttribute('aria-busy')).toBe('true')
  menu.sendState({ mode: 'map', audioMuted: false })
  expect(sound.getAttribute('aria-busy')).toBe('true')

  menu.sendState({ mode: 'map', audioMuted: true })
  expect(sound.getAttribute('aria-checked')).toBe('false')
  await menuPlayer.user.click(sound)
  await vi.waitFor(() =>
    expect(menu.command.mock.calls.slice(-2)).toEqual([
      [28, 0, 0, 0, 0, 0],
      [28, 0, 1, 0, 0, 0],
    ]),
  )
  expect(sound.disabled).toBe(true)
  menu.sendState({ mode: 'map', audioMuted: false })
  expect(sound.disabled).toBe(false)
  expect(sound.getAttribute('aria-checked')).toBe('true')
  expect(localStorage.getItem('heroes-goonk.audio-muted')).toBe('false')
})

it('reports when the browser audio context cannot be recovered', async () => {
  const menu = await mountGameMenu({
    language: 'fr',
    engine: { SDL2: { audioContext: { state: 'closed' } } },
  })
  menu.sendState({ mode: 'map', audioMuted: false })
  await openSettings()
  const dialog = menu.dialog()
  expectStatus('indisponible')
  await menuPlayer.user.click(soundSwitch())
  menu.sendState({ mode: 'map', audioMuted: true })
  await menuPlayer.user.click(soundSwitch())
  await vi.waitFor(() => expectStatus('relancer'))
  expect(menu.command.mock.calls).toEqual([
    [28, 1, 0, 0, 0, 0],
    [28, 0, 0, 0, 0, 0],
  ])
})

it('distinguishes paused audio from a running game with zero volume', async () => {
  const audioContext = {
    state: 'suspended',
    resume: vi.fn().mockRejectedValue(new Error('Audio requires permission')),
  }
  const menu = await mountGameMenu({
    language: 'fr',
    engine: { SDL2: { audioContext } },
  })
  menu.sendState({ mode: 'map', audioMuted: false })
  await openSettings()
  expectStatus('Audio en pause')
  audioContext.state = 'running'
  menu.sendState({
    mode: 'map',
    audioMuted: false,
    soundVolume: 0,
    musicVolume: 0,
  })
  expectStatus('Volume du jeu à zéro')
})

it('keeps the mute request usable when the browser cannot persist the preference', async () => {
  const menu = await mountGameMenu()
  menu.sendState({ mode: 'map', audioMuted: false })
  await openSettings()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Storage is full', 'QuotaExceededError')
  })
  await menuPlayer.user.click(soundSwitch())
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(28, 1, 0, 0, 0, 0)
  menu.sendState({ mode: 'map', audioMuted: true })
  expect(soundSwitch().getAttribute('aria-checked')).toBe('false')
  expect(localStorage.getItem('heroes-goonk.audio-muted')).toBeNull()
})

it('leaves the screen to the reconnection when a hosted match is cut', async () => {
  const menu = await mountGameMenu()
  menu.emit('goonk-hosted-link-lost')
  expect(menu.dialog().open).toBe(false)
  await openSettings()
  expect(menu.dialog().open).toBe(true)
  menu.emit('goonk-hosted-link-lost')
  expect(menu.dialog().open).toBe(false)
})
