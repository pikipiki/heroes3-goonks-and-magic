import { expect, it, vi } from 'vitest'
import { mountGameMenu } from './game-menu-fixtures.mjs'
import { menuPlayer } from './game-menu-player-fixtures.mjs'

const combatWarning = /^(?:Termine le combat|Finish combat) (?:avant|before)/u
const iphoneHelp = (player) =>
  player.inDialog().getByRole('link', { name: 'Apple iPhone help' })
const sizes = (player) =>
  player
    .inDialog()
    .getAllByRole('definition')
    .map((size) => size.textContent)

it.each([
  ['fr', { phase: 'saved' }, 'Partie sauvegardée.'],
  ['en', { phase: 'saved' }, 'Game saved.'],
  ['en', { phase: 'error', error: 'Disk full' }, 'Disk full'],
  ['en', { phase: 'idle' }, 'Saving is unavailable right now.'],
  ['fr', { phase: 'error' }, 'Échec de la sauvegarde.'],
  ['en', { phase: 'error' }, 'Save failed.'],
  ['fr', { phase: 'idle' }, 'Sauvegarde indisponible pour le moment.'],
])(
  'reports a manual save outcome in %s for %j',
  async (language, result, message) => {
    const menu = await mountGameMenu({ language })
    const player = menuPlayer(menu)
    const requested = vi.fn()
    window.addEventListener('goonk-save-now', requested, { once: true })
    menu.sendState({
      mode: 'map',
      day: 1,
      autosaveAllowed: true,
      heroMoving: true,
    })
    await player.open()
    expect(player.find('save').disabled).toBe(true)
    menu.sendState({ mode: 'map', day: 1, autosaveAllowed: true })
    await player.press('save')
    expect(requested).toHaveBeenCalledOnce()

    menu.emit('goonk-autosave-status', { phase: 'saving' })
    expect(player.find('save').disabled).toBe(true)
    expect(player.find('save').getAttribute('aria-busy')).toBe('true')
    menu.emit('goonk-autosave-status', result)
    expect(player.status()).toBe(message)
    expect(player.find('save').getAttribute('aria-busy')).toBe('false')
  },
)

it.each(['fr', 'en'])(
  'shows when autosaving is deferred and when a saved copy exists in %s',
  async (language) => {
    const menu = await mountGameMenu({ language })
    const player = menuPlayer(menu)
    menu.sendState({ mode: 'battle', day: 1 })
    await player.open()
    const autosave = player
      .inDialog()
      .getByText(/^(?:Sauvegarde automatique|Auto-save)/u)
    menu.emit('goonk-autosave-status', { phase: 'idle', deferred: true })
    expect(autosave.textContent).toMatch(/sauvegarde différée|save deferred/i)
    const lastSaved = Date.UTC(2026, 11, 4, 10)
    menu.emit('goonk-autosave-status', {
      phase: 'idle',
      deferred: true,
      lastSaved,
    })
    expect(autosave.textContent).toMatch(/dernière à|last saved at/i)
    menu.emit('goonk-autosave-status', { phase: 'saved', lastSaved })
    expect(autosave.textContent).toContain('cycle 10 s')
  },
)

it('updates cheat availability and sends the chosen engine command only when allowed', async () => {
  const menu = await mountGameMenu({ language: 'fr' })
  const player = menuPlayer(menu)
  menu.sendState({ mode: 'map', day: 1, cheatsAllowed: false })
  await player.open()
  expect(player.find('cheats')).toBeNull()
  menu.sendState({ mode: 'map', day: 1, cheatsAllowed: true })
  await player.press('cheats')
  const cheats = player
    .inDialog()
    .getAllByRole('button', { name: /^Appliquer/u })
  expect(cheats.map((cheat) => cheat.disabled)).toEqual(Array(8).fill(true))
  menu.sendState({
    mode: 'map',
    day: 1,
    cheatsAllowed: true,
    cheatReady: true,
    heroName: 'Héros <Goonk>',
  })
  expect(player.inDialog().getByText('Héros <Goonk>')).toBeTruthy()
  const movementName = 'Appliquer : Déplacements illimités'
  const movement = player.find(movementName)
  const buildings = player.find('Appliquer : Tout construire dans la ville')
  expect(buildings.disabled).toBe(true)
  menu.sendState(window.goonkGameMenuState.native)
  expect(player.find(movementName)).toBe(movement)
  await player.user.click(buildings)
  await player.user.click(movement)
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(29, 1, 0, 0, 0, 0)
  expect(player.status()).toContain('vcmimove')
})

it('summarizes game data and saves and prevents leaving during combat', async () => {
  const storageList = vi.fn().mockResolvedValue({
    'Data/H3.lod': { length: 2048 },
    'Saves/one.vsgm1': { length: 1024 },
    'Maps/folder': { isDir: true },
  })
  const menu = await mountGameMenu({ storageList })
  const player = menuPlayer(menu)
  menu.sendState({ mode: 'battle', day: 1 })
  await player.open()
  await player.press('storage')
  expect(player.find('manage-storage').disabled).toBe(true)
  const warning = player.inDialog().getByText(combatWarning)
  menu.sendState({ mode: 'dialog', day: 1 })
  expect(player.inDialog().getByText(combatWarning)).toBe(warning)
  expect(player.find('manage-storage').disabled).toBe(true)
  await vi.waitFor(() =>
    expect(sizes(player)).toEqual(['2 KB', '1 KB · 1 file']),
  )
  await player.press('storage-help')
  expect(menu.dialog().dataset.page).toBe('storage-help')
  await player.press('back')
  expect(menu.dialog().dataset.page).toBe('storage')
  menu.sendState({ mode: 'map', day: 1 })
  expect(player.find('manage-storage').disabled).toBe(false)
  expect(player.inDialog().queryByText(combatWarning)).toBeNull()
  const assign = vi.fn()
  const destination = new URL(location.href)
  vi.stubGlobal('location', Object.assign(destination, { assign }))
  await player.press('manage-storage')
  expect(assign).toHaveBeenCalledOnce()
  expect(assign.mock.calls[0][0].pathname).toMatch(/\/storage\.html$/)
})

it('shows a storage error and leaves temporary sessions isolated from local files', async () => {
  const storageList = vi.fn().mockRejectedValue(new Error('offline'))
  const menu = await mountGameMenu({ language: 'fr', storageList })
  const player = menuPlayer(menu)
  await player.open()
  await player.press('storage')
  await vi.waitFor(() =>
    expect(sizes(player)).toEqual([
      'Mesure indisponible',
      'Mesure indisponible',
    ]),
  )
  await player.press('close')
  window.Module.goonkTemporaryStorage = true
  await player.open()
  await player.press('storage')
  expect(player.inDialog().getByText(/Mode temporaire/u)).toBeTruthy()
  menu.sendState({ mode: 'battle', day: 1 })
  expect(player.inDialog().queryByText(combatWarning)).toBeNull()
  expect(storageList).toHaveBeenCalledOnce()
})

it('does not replace the storage help when a pending size request finishes', async () => {
  const { promise: sizes, resolve: finishListing } = Promise.withResolvers()
  const storageList = vi.fn(() => sizes)
  const menu = await mountGameMenu({ storageList })
  const player = menuPlayer(menu)
  await player.open()
  await player.press('storage')
  const [calculating] = player.inDialog().getAllByRole('definition')
  menu.sendState({ mode: 'map' })
  expect(player.inDialog().getAllByRole('definition')[0]).toBe(calculating)
  expect(storageList).toHaveBeenCalledOnce()

  await player.press('storage-help')
  const help = iphoneHelp(player)
  finishListing({ 'Data/H3.lod': { length: 2048 } })
  await Promise.resolve()
  menu.sendState({ mode: 'map' })
  expect(iphoneHelp(player)).toBe(help)
  expect(player.inDialog().queryByRole('definition')).toBeNull()
})
