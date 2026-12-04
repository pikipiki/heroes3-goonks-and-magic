import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createLobbyChoices } from '../../web/lobby-choices.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { useStyleIterator } from './creature-presentation-fixtures.mjs'

useStyleIterator()
const initialLanguage = localeSession.language
const initialChoice = { mode: 'lobby', maps: [] }
const initialDecode = HTMLImageElement.prototype.decode
const initialScrollIntoView = HTMLElement.prototype.scrollIntoView

beforeEach(() => {
  HTMLImageElement.prototype.decode = vi.fn().mockResolvedValue()
  vi.stubGlobal('CSS', { escape: String })
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  HTMLElement.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  HTMLImageElement.prototype.decode = initialDecode
  HTMLElement.prototype.scrollIntoView = initialScrollIntoView
  installScreenComponents().dispose()
  document.body.replaceChildren()
  localeSession.language = initialLanguage
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function mountLobby(markup, initialState = initialChoice, isScenarioPending) {
  const menu = document.createElement('section')
  menu.innerHTML = markup
  document.body.append(menu)
  let state = initialState
  const onChange = vi.fn()
  menu
    .querySelectorAll('select')
    .forEach((input) => input.addEventListener('change', onChange))
  const choices = createLobbyChoices({
    menu,
    getState: () => state,
    isScenarioPending,
  })
  const update = (snapshot) => {
    state = snapshot
    choices.update(snapshot)
  }
  update(state)
  return { menu, onChange, update }
}

it('keeps difficulty radios mounted while the engine confirms a choice', () => {
  localeSession.language = 'fr'
  const { menu, onChange, update } = mountLobby(
    '<label>Difficulté<select id="mobile-difficulty"><option value="0">Facile</option><option value="1">Normal</option><option value="2" disabled>Difficile</option></select></label>',
  )
  const controls = menu.querySelector('.lobby-setting')
  const difficulty = menu.querySelector('#mobile-difficulty')
  const normal = controls.querySelector('[data-setup-choice][value="1"]')
  expect(controls.querySelector('.lobby-choice-help').textContent).toBe(
    'Une aventure tranquille',
  )
  expect(
    controls.querySelector('[data-setup-choice][value="2"]').disabled,
  ).toBe(true)
  normal.checked = true
  normal.dispatchEvent(new Event('change', { bubbles: true }))
  expect(difficulty.value).toBe('1')
  expect(onChange).toHaveBeenCalledOnce()
  expect(controls.querySelector('.lobby-choice-help').textContent).toBe(
    'Le défi classique',
  )
  difficulty.disabled = true
  difficulty.dataset.updating = 'true'
  update(initialChoice)
  expect(controls.querySelector('[data-setup-choice][value="1"]')).toBe(normal)
  expect(normal.disabled).toBe(true)
  expect(controls.getAttribute('aria-busy')).toBe('true')
})

it('keeps player counts inside the choices accepted by the source control', () => {
  localeSession.language = 'en'
  const { menu, onChange, update } = mountLobby(
    '<label>Players<select data-custom-players><option value="2">Two</option><option value="3">Three</option></select></label><label>Humans<select data-custom-humans><option value="1">One</option><option value="2">Two</option></select></label>',
  )
  const players = menu.querySelector('[data-setting="players"]')
  expect(players.querySelector('output').textContent).toBe('2New map players')
  expect(players.querySelector('[data-counter="-1"]').disabled).toBe(true)
  players.querySelector('[data-counter="1"]').click()
  expect(players.querySelector('output').textContent).toBe('3New map players')
  expect(onChange).toHaveBeenCalledOnce()
  expect(players.querySelector('[data-counter="1"]').disabled).toBe(true)
  localeSession.language = 'fr'
  update(initialChoice)
  expect(
    menu.querySelector('[data-setting="humans"] output span').textContent,
  ).toBe('Joueurs humains')
  expect(players.querySelector('output span').textContent).toBe(
    'Joueurs sur la nouvelle carte',
  )
})

it('opens the map picker, applies a selected map and switches to saved games', () => {
  const { menu, onChange, update } = mountLobby(
    '<label>Map<select id="mobile-map-select"><option value="1">First map</option><option value="2">Second map</option></select></label>',
  )
  const card = menu.querySelector('.lobby-choice-card')
  card.click()
  const dialog = menu.querySelector('.lobby-picker')
  expect(dialog.open).toBe(true)
  expect(dialog.querySelector('h2').textContent).toBe('Adventure map')
  dialog.querySelector('[data-choice-value="2"]').click()
  expect(menu.querySelector('#mobile-map-select').value).toBe('2')
  expect(onChange).toHaveBeenCalledOnce()
  expect(dialog.open).toBe(false)
  update({ mode: 'load' })
  expect(card.querySelector('small').textContent).toBe('Saved adventure')
  card.click()
  expect(dialog.querySelector('h2').textContent).toBe('Saved game')
  update({ mode: 'map' })
  expect(dialog.open).toBe(false)
})

it('waits for castle artwork before opening and discards an opening after leaving the lobby', async () => {
  const { menu, onChange, update } = mountLobby(
    '<label>Castle<select id="mobile-faction-select"><option value="0">Castle</option><option value="9">Goonk</option></select></label>',
    {
      ...initialChoice,
      factions: [
        { id: 0, key: 'core:castle' },
        { id: 9, key: 'goonk:goonk' },
      ],
    },
  )
  const card = menu.querySelector('.lobby-choice-card')
  card.click()
  expect(card.getAttribute('aria-busy')).toBe('true')
  await vi.waitFor(() => expect(menu.querySelector('dialog').open).toBe(true))
  expect(
    menu.querySelector('[data-choice-value="0"]').getAttribute('aria-pressed'),
  ).toBe('true')
  menu.querySelector('[data-choice-value="9"]').click()
  expect(menu.querySelector('#mobile-faction-select').value).toBe('9')
  expect(onChange).toHaveBeenCalledOnce()
  card.click()
  update({ mode: 'map' })
  await Promise.resolve()
  expect(menu.querySelector('dialog').open).toBe(false)
  expect(card.hasAttribute('aria-busy')).toBe(false)
})

it('shows native map metadata and leaves unavailable maps unselectable', () => {
  localeSession.language = 'fr'
  const map = {
    index: 1,
    width: 72,
    height: 72,
    players: 4,
    humanSeats: 2,
    humanCastleChoices: 1,
    castleChoice: true,
  }
  const state = { mode: 'lobby', maps: [map], lobbyHumanCount: 2 }
  const { menu, onChange, update } = mountLobby(
    '<label>Map<select id="mobile-map-select"><option value="1">Forêt &amp; montagnes</option><option value="2" disabled>Indisponible</option></select></label>',
    state,
  )
  const card = menu.querySelector('.lobby-choice-card')
  expect(card.querySelector('small').textContent).toContain(
    'Faction au choix (1/2)',
  )
  expect(card.querySelector('strong').textContent).toBe('Forêt & montagnes')
  card.click()
  const dialog = menu.querySelector('dialog')
  expect(dialog.querySelector('.lobby-map-meta').textContent).toContain(
    '2 humains',
  )
  const unavailable = dialog.querySelector('[data-choice-value="2"]')
  expect(unavailable.disabled).toBe(true)
  unavailable.click()
  expect(onChange).not.toHaveBeenCalled()
  dialog.querySelector('[data-picker-close]').click()
  expect(dialog.open).toBe(false)
  update({
    ...state,
    customMap: true,
    selectedMap: 'Ma carte',
    customMapOptions: { size: 108, players: 6 },
  })
  expect(card.querySelector('small').textContent).toBe('L · 6 joueurs')
  expect(card.querySelector('strong').textContent).toBe('Ma carte')
  const select = menu.querySelector('select')
  select.dataset.updating = 'true'
  update(state)
  expect(card.querySelector('strong').textContent).toBe('Selecting scenario…')
  select.replaceChildren()
  update({ mode: 'load' })
  expect(card.querySelector('strong').textContent).toBe('Loading scenarios…')
  expect(card.disabled).toBe(true)
})

it('uses player-specific faction art and updates its title without a second decode', async () => {
  let pending = true
  const { menu, update } = mountLobby(
    '<label><span class="lobby-player-label">Rouge</span><select data-player-castle="1"><option value="9">Goonk</option></select></label>',
    {
      ...initialChoice,
      players: [{ color: 1, factions: [{ id: 9, key: 'goonk:goonk' }] }],
    },
    () => pending,
  )
  const card = menu.querySelector('.lobby-choice-card')
  expect(menu.querySelector('[data-player-colour="1"]')).not.toBeNull()
  expect(card.querySelector('figure img')).toBeNull()
  pending = false
  update(initialChoice)
  await vi.waitFor(() =>
    expect(card.querySelector('strong').textContent).toBe('Goonk'),
  )
  const select = menu.querySelector('select')
  select.options[0].textContent = 'Château Goonk'
  update(initialChoice)
  expect(card.querySelector('strong').textContent).toBe('Château Goonk')
  select.closest('label').remove()
  update({ mode: 'map' })
  expect(card.isConnected).toBe(false)
})

it('retains the configured size and income choices as native radios', () => {
  const { menu, onChange, update } = mountLobby(
    '<label>Size<select data-custom-size><option value="36">Small</option><option value="72">Medium</option></select></label><label>Income<select data-player-income="6"><option value="0">Normal</option><option value="1">Increased</option></select></label>',
  )
  const size = menu.querySelector('[data-setting="size"]')
  const income = menu.querySelector('[data-setting="income-6"]')
  const medium = size.querySelector('[data-setup-choice][value="72"]')
  medium.dispatchEvent(new Event('change', { bubbles: true }))
  expect(onChange).not.toHaveBeenCalled()
  medium.checked = true
  medium.dispatchEvent(new Event('change', { bubbles: true }))
  expect(menu.querySelector('[data-custom-size]').value).toBe('72')
  expect(onChange).toHaveBeenCalledOnce()
  expect(income.querySelector('[data-setup-choice]:checked').value).toBe('0')
  menu.querySelector('[data-player-income]').closest('label').hidden = true
  update(initialChoice)
  expect(income.hidden).toBe(true)
})

it('closes the map picker when its native select is removed by a lobby refresh', () => {
  const { menu, update } = mountLobby(
    '<label>Map<select id="mobile-map-select"><option value="1">First map</option></select></label>',
    {
      mode: 'lobby',
      maps: [
        { index: 1, players: 2, width: 36, height: 36, castleChoice: false },
      ],
    },
  )
  menu.querySelector('.lobby-choice-card').click()
  const dialog = menu.querySelector('dialog')
  expect(dialog.open).toBe(true)
  menu.querySelector('select').closest('label').remove()
  update(initialChoice)
  expect(dialog.open).toBe(false)
  expect(menu.querySelector('.lobby-setting')).toBeNull()
})

it('allows a castle choice when artwork fails to decode', async () => {
  HTMLImageElement.prototype.decode = vi
    .fn()
    .mockRejectedValue(new Error('offline'))
  const { menu, onChange } = mountLobby(
    '<label>Castle<select id="mobile-faction-select"><option value="0">Castle</option><option value="9">Goonk</option></select></label>',
  )
  const card = menu.querySelector('.lobby-choice-card')
  await vi.waitFor(() =>
    expect(card.querySelector('figure img').hidden).toBe(true),
  )
  card.click()
  await vi.waitFor(() => expect(menu.querySelector('dialog').open).toBe(true))
  const choice = menu.querySelector('[data-choice-value="9"]')
  expect(choice.querySelector('img').hidden).toBe(true)
  expect(choice.textContent).toContain('Goonk')
  const dialog = menu.querySelector('dialog')
  dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
  choice.click()
  expect(onChange).not.toHaveBeenCalled()
  dialog.close()
  card.click()
  await vi.waitFor(() => expect(dialog.open).toBe(true))
  const currentChoice = dialog.querySelector('[data-choice-value="9"]')
  currentChoice.click()
  expect(onChange).toHaveBeenCalledOnce()
})
