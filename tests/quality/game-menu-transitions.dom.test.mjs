import { screen } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { mountGameMenu } from './game-menu-fixtures.mjs'
import {
  gameMenuDialog,
  menuPlayer,
  openMenuPage,
} from './game-menu-player-fixtures.mjs'

const storageName = /^(?:Game storage|Stockage du jeu)$/u
const settingsName = /^(?:Settings|Réglages)$/u
const newGameName = /^(?:New game|Nouvelle partie)$/u
const soundName = /^(?:Sound|Son)$/u
const pressSound = () =>
  menuPlayer.user.click(screen.getByRole('switch', { name: soundName }))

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
  await openMenuPage(storageName)
  await menuPlayer.press('Back')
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
  const gameSize = () => gameMenuDialog().getAllByRole('definition')[0]
  const combatWarning = () =>
    screen.queryByText('Termine le combat avant de libérer l’espace du jeu.')
  menu.sendState({ mode: 'battle', day: 1 })
  await openMenuPage(storageName)
  expect(combatWarning()).not.toBeNull()
  await menuPlayer.press('Fermer')
  expect(menu.dialog().open).toBe(false)
  await vi.waitFor(() => expect(combatWarning()).toBeNull())

  menu.sendState({ mode: 'map', day: 1 })
  await openMenuPage(storageName)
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
  await openMenuPage(newGameName)
  expect(menu.dialog().dataset.page).toBe('new-game')
  menu.toggle().click()
  expect(menu.dialog().open).toBe(true)
  expect(menu.dialog().dataset.page).toBe('home')
  await menuPlayer.press(settingsName)
  expect(menu.dialog().dataset.page).toBe('settings')
  expect(screen.getByRole('switch', { name: soundName })).toBeTruthy()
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
  await openMenuPage(settingsName)
  await pressSound()
  menu.sendState({ mode: 'map', audioMuted: false })
  await pressSound()
  const status = gameMenuDialog().getAllByRole('status').at(-1)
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
