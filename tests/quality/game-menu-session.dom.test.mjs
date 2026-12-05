import { expect, it, vi } from 'vitest'
import { mountGameMenu } from './game-menu-fixtures.mjs'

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
    const requested = vi.fn()
    window.addEventListener('goonk-save-now', requested, { once: true })
    menu.sendState({
      mode: 'map',
      day: 1,
      autosaveAllowed: true,
      heroMoving: true,
    })
    menu.toggle().click()
    expect(menu.action('save').disabled).toBe(true)
    menu.sendState({ mode: 'map', day: 1, autosaveAllowed: true })
    menu.action('save').click()
    expect(requested).toHaveBeenCalledOnce()

    menu.emit('goonk-autosave-status', { phase: 'saving' })
    expect(menu.action('save').disabled).toBe(true)
    expect(menu.action('save').getAttribute('aria-busy')).toBe('true')
    menu.emit('goonk-autosave-status', result)
    expect(menu.dialog().querySelector('.game-menu-status').textContent).toBe(
      message,
    )
    expect(menu.action('save').getAttribute('aria-busy')).toBe('false')
  },
)

it.each(['fr', 'en'])(
  'shows when autosaving is deferred and when a saved copy exists in %s',
  async (language) => {
    const menu = await mountGameMenu({ language })
    menu.sendState({ mode: 'battle', day: 1 })
    menu.toggle().click()
    const autosave = menu.dialog().querySelector('.autosave-status')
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
  menu.sendState({ mode: 'map', day: 1, cheatsAllowed: false })
  menu.toggle().click()
  expect(menu.action('cheats').hidden).toBe(true)
  menu.sendState({ mode: 'map', day: 1, cheatsAllowed: true })
  menu.action('cheats').click()
  expect(menu.dialog().querySelectorAll('[data-cheat]:disabled')).toHaveLength(
    8,
  )
  menu.sendState({
    mode: 'map',
    day: 1,
    cheatsAllowed: true,
    cheatReady: true,
    heroName: 'Héros <Goonk>',
  })
  expect(menu.dialog().querySelector('.game-menu-body p').textContent).toBe(
    'Héros <Goonk>',
  )
  const movement = menu.dialog().querySelector('[data-cheat="1"]')
  const buildings = menu.dialog().querySelector('[data-cheat="4"]')
  expect(buildings.disabled).toBe(true)
  menu.sendState(window.goonkGameMenuState.native)
  expect(menu.dialog().querySelector('[data-cheat="1"]')).toBe(movement)
  buildings.click()
  movement.click()
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(29, 1, 0, 0, 0, 0)
  expect(
    menu.dialog().querySelector('.game-menu-status').textContent,
  ).toContain('vcmimove')
})

it('summarizes game data and saves and prevents leaving during combat', async () => {
  const storageList = vi.fn().mockResolvedValue({
    'Data/H3.lod': { length: 2048 },
    'Saves/one.vsgm1': { length: 1024 },
    'Maps/folder': { isDir: true },
  })
  const menu = await mountGameMenu({ storageList })
  menu.sendState({ mode: 'battle', day: 1 })
  menu.toggle().click()
  menu.action('storage').click()
  expect(menu.action('manage-storage').disabled).toBe(true)
  const warning = menu.dialog().querySelector('.storage-combat')
  expect(warning.textContent).toContain('Termine le combat')
  menu.sendState({ mode: 'dialog', day: 1 })
  expect(menu.dialog().querySelector('.storage-combat')).toBe(warning)
  expect(menu.action('manage-storage').disabled).toBe(true)
  await vi.waitFor(() =>
    expect(menu.dialog().querySelector('[data-storage-game]').textContent).toBe(
      '2 KB',
    ),
  )
  expect(menu.dialog().querySelector('[data-storage-saves]').textContent).toBe(
    '1 KB · 1 file',
  )
  menu.action('storage-help').click()
  expect(menu.dialog().dataset.page).toBe('storage-help')
  menu.dialog().querySelector('footer [data-menu="back"]').click()
  expect(menu.dialog().dataset.page).toBe('storage')
  menu.sendState({ mode: 'map', day: 1 })
  expect(menu.action('manage-storage').disabled).toBe(false)
  expect(menu.dialog().querySelector('.storage-combat')).toBeNull()
  const assign = vi.fn()
  const destination = new URL(location.href)
  vi.stubGlobal('location', Object.assign(destination, { assign }))
  menu.action('manage-storage').click()
  expect(assign).toHaveBeenCalledOnce()
  expect(assign.mock.calls[0][0].pathname).toMatch(/\/storage\.html$/)
})

it('shows a storage error and leaves temporary sessions isolated from local files', async () => {
  const storageList = vi.fn().mockRejectedValue(new Error('offline'))
  const menu = await mountGameMenu({ language: 'fr', storageList })
  menu.toggle().click()
  menu.action('storage').click()
  await vi.waitFor(() =>
    expect(menu.dialog().querySelector('[data-storage-game]').textContent).toBe(
      'Mesure indisponible',
    ),
  )
  expect(menu.dialog().querySelector('[data-storage-saves]').textContent).toBe(
    'Mesure indisponible',
  )
  menu.action('close').click()
  window.Module.goonkTemporaryStorage = true
  menu.toggle().click()
  menu.action('storage').click()
  expect(menu.dialog().querySelector('.game-menu-body').textContent).toContain(
    'Mode temporaire',
  )
  menu.sendState({ mode: 'battle', day: 1 })
  expect(menu.dialog().querySelector('.storage-combat')).toBeNull()
  expect(storageList).toHaveBeenCalledOnce()
})

it('does not replace the storage help when a pending size request finishes', async () => {
  const { promise: sizes, resolve: finishListing } = Promise.withResolvers()
  const storageList = vi.fn(() => sizes)
  const menu = await mountGameMenu({ storageList })
  menu.toggle().click()
  menu.action('storage').click()
  const calculating = menu.dialog().querySelector('[data-storage-game]')
  menu.sendState({ mode: 'map' })
  expect(menu.dialog().querySelector('[data-storage-game]')).toBe(calculating)
  expect(storageList).toHaveBeenCalledOnce()

  menu.action('storage-help').click()
  const content = menu.dialog().querySelector('.game-menu-body')
  const help = content.firstElementChild
  finishListing({ 'Data/H3.lod': { length: 2048 } })
  await Promise.resolve()
  menu.sendState({ mode: 'map' })
  expect(content.firstElementChild).toBe(help)
  expect(menu.dialog().querySelector('[data-storage-game]')).toBeNull()
})
