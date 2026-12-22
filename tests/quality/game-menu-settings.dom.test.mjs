import { expect, it, vi } from 'vitest'
import { mountGameMenu } from './game-menu-fixtures.mjs'

function changeControl(dialog, attribute, value) {
  const control = dialog.querySelector(`[${attribute}]`)
  if (typeof value === 'boolean') control.checked = value
  else control.value = value
  control.dispatchEvent(new Event('change', { bubbles: true }))
}

it('preserves application preferences and translates the save action when language changes', async () => {
  const menu = await mountGameMenu({ language: 'en' })
  menu.sendState({ mode: 'map', day: 1, autosaveAllowed: true })
  menu.toggle().click()
  menu.action('settings').click()
  const dialog = menu.dialog()
  expect(dialog.dataset.page).toBe('settings')
  expect(dialog.querySelector('header [data-menu="back"]')).toBeNull()
  expect(dialog.querySelectorAll('[data-menu="back"]')).toHaveLength(1)

  changeControl(dialog, 'data-map-one-click', false)
  changeControl(dialog, 'data-battle-one-click', true)
  changeControl(dialog, 'data-spell-one-click', true)
  changeControl(dialog, 'data-battle-loss-estimates', false)
  changeControl(dialog, 'data-default-battle-view', 'vertical')
  changeControl(dialog, 'data-language', 'fr')
  expect(localStorage.getItem('heroes-goonk.map-two-clicks')).toBe('true')
  expect(localStorage.getItem('heroes-goonk.battle-one-click')).toBe('true')
  expect(localStorage.getItem('heroes-goonk.spell-one-click')).toBe('true')
  expect(localStorage.getItem('heroes-goonk.battle-loss-estimates')).toBe(
    'false',
  )
  expect(localStorage.getItem('heroes-goonk.default-battle-view')).toBe(
    'vertical',
  )
  expect(menu.action('save')).toBeNull()
  dialog.querySelector('footer [data-menu="back"]').click()
  expect(menu.action('save').textContent).toBe('Sauvegarder')
  menu.action('settings').click()
  expect(dialog.querySelector('[data-map-one-click]').checked).toBe(false)
  expect(dialog.querySelector('[data-default-battle-view]').value).toBe(
    'vertical',
  )
  expect(dialog.querySelector('[data-language]').value).toBe('fr')
  changeControl(dialog, 'data-language', 'en')
  expect(menu.action('save')).toBeNull()
  dialog.querySelector('footer [data-menu="back"]').click()
  expect(menu.action('save').textContent).toBe('Save')
})

it('waits for movement settings and sends the selected preferences to the engine', async () => {
  const menu = await mountGameMenu({ language: 'fr' })
  menu.toggle().click()
  menu.action('settings').click()
  const dialog = menu.dialog()
  expect(dialog.querySelector('[data-map-speed]').disabled).toBe(true)
  expect(dialog.querySelector('.map-settings-health').textContent).toContain(
    'Chargement',
  )
  menu.sendState({
    mode: 'map',
    mapSettings: { moveTime: 150, enemyMoveTime: 150 },
  })
  expect(dialog.querySelector('[data-map-speed]').disabled).toBe(false)
  dialog.querySelector('[data-map-speed]').focus()
  const focusedSpeed = dialog.querySelector('[data-map-speed]')
  menu.sendState({
    mode: 'map',
    mapSettings: { moveTime: 50, enemyMoveTime: 50 },
  })
  expect(focusedSpeed.value).toBe('150')
  focusedSpeed.blur()
  changeControl(dialog, 'data-map-speed', '0')
  expect(menu.command).toHaveBeenLastCalledWith(46, 0, 0, 0, 0, 0)
  expect(dialog.querySelector('#enemy-movement-help').textContent).toContain(
    'instantanée',
  )
  expect(dialog.querySelector('.map-settings-health').textContent).toContain(
    'Application',
  )
  changeControl(dialog, 'data-hide-enemy', true)
  expect(menu.command).toHaveBeenLastCalledWith(46, 0, 1, 0, 0, 0)
  expect(dialog.querySelector('#enemy-movement-help').textContent).toContain(
    'sans animation',
  )
  menu.sendState({
    mode: 'map',
    mapSettings: { moveTime: 0, enemyMoveTime: -1 },
  })
  expect(dialog.querySelector('.map-settings-health').textContent).toContain(
    'conservés',
  )
  expect(JSON.parse(localStorage.getItem('heroes-goonk.map-settings'))).toEqual(
    {
      moveTime: 0,
      hideEnemyMoves: true,
    },
  )
})

it('applies movement settings for the session when browser storage is unavailable', async () => {
  const menu = await mountGameMenu({ language: 'fr' })
  menu.sendState({
    mode: 'map',
    mapSettings: { moveTime: 150, enemyMoveTime: 150 },
  })
  menu.toggle().click()
  menu.action('settings').click()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Storage is full', 'QuotaExceededError')
  })
  const dialog = menu.dialog()
  changeControl(dialog, 'data-hide-enemy', true)
  expect(menu.command).toHaveBeenLastCalledWith(46, 150, 1, 0, 0, 0)
  expect(dialog.querySelector('.game-menu-status').textContent).toBe(
    'Réglages appliqués pour cette session.',
  )
  expect(localStorage.getItem('heroes-goonk.map-settings')).toBeNull()
})

it('applies saved mute on initialization and waits for acknowledgement before restoring audio', async () => {
  localStorage.setItem('heroes-goonk.audio-muted', 'true')
  const audioContext = { state: 'running' }
  const menu = await mountGameMenu({
    language: 'fr',
    engine: { SDL2: { audioContext } },
  })
  menu.toggle().click()
  menu.action('settings').click()
  const sound = menu.action('sound')
  expect(sound.disabled).toBe(true)
  menu.sendState({ mode: 'map', audioMuted: false })
  expect(menu.command).toHaveBeenLastCalledWith(28, 1, 0, 0, 0, 0)
  expect(sound.getAttribute('aria-busy')).toBe('true')
  menu.sendState({ mode: 'map', audioMuted: false })
  expect(sound.getAttribute('aria-busy')).toBe('true')

  menu.sendState({ mode: 'map', audioMuted: true })
  expect(sound.getAttribute('aria-checked')).toBe('false')
  sound.click()
  expect(menu.command).toHaveBeenLastCalledWith(28, 0, 0, 0, 0, 0)
  await vi.waitFor(() =>
    expect(menu.command).toHaveBeenLastCalledWith(28, 0, 1, 0, 0, 0),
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
  menu.toggle().click()
  menu.action('settings').click()
  const dialog = menu.dialog()
  expect(dialog.querySelector('.audio-health').textContent).toContain(
    'indisponible',
  )
  menu.action('sound').click()
  menu.sendState({ mode: 'map', audioMuted: true })
  menu.action('sound').click()
  await vi.waitFor(() =>
    expect(dialog.querySelector('.game-menu-status').textContent).toContain(
      'relancer',
    ),
  )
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
  menu.toggle().click()
  menu.action('settings').click()
  const health = menu.dialog().querySelector('.audio-health')
  expect(health.textContent).toContain('Audio en pause')
  audioContext.state = 'running'
  menu.sendState({
    mode: 'map',
    audioMuted: false,
    soundVolume: 0,
    musicVolume: 0,
  })
  expect(health.textContent).toContain('Volume du jeu à zéro')
})

it('keeps the mute request usable when the browser cannot persist the preference', async () => {
  const menu = await mountGameMenu()
  menu.sendState({ mode: 'map', audioMuted: false })
  menu.toggle().click()
  menu.action('settings').click()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Storage is full', 'QuotaExceededError')
  })
  menu.action('sound').click()
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(28, 1, 0, 0, 0, 0)
  menu.sendState({ mode: 'map', audioMuted: true })
  expect(menu.action('sound').getAttribute('aria-checked')).toBe('false')
  expect(localStorage.getItem('heroes-goonk.audio-muted')).toBeNull()
})
