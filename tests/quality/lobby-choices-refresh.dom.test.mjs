import { expect, it, vi } from 'vitest'
import { initialChoice, mountLobby } from './lobby-choices-fixtures.mjs'

const castleSelect =
  '<label>Castle<select id="mobile-faction-select"><option value="0">Castle</option><option value="9">Goonk</option></select></label>'

it('keeps the most recent faction illustration when an older decode finishes last', async () => {
  const { promise: earlierArtwork, resolve: finishEarlierArtwork } =
    Promise.withResolvers()
  HTMLImageElement.prototype.decode = vi.fn(() => earlierArtwork)
  const state = {
    ...initialChoice,
    factions: [
      { id: 0, key: 'core:castle' },
      { id: 9, key: 'goonk:goonk' },
    ],
  }
  const { menu, update } = mountLobby(castleSelect, state)
  const card = menu.querySelector('.lobby-choice-card')
  const select = menu.querySelector('select')
  HTMLImageElement.prototype.decode = vi.fn().mockResolvedValue()
  select.value = '9'
  update(state)
  await vi.waitFor(() =>
    expect(card.querySelector('strong').textContent).toBe('Goonk'),
  )
  const currentArtwork = card.querySelector('figure')
  finishEarlierArtwork()
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
  expect(card.querySelector('figure')).toBe(currentArtwork)
  expect(card.querySelector('strong').textContent).toBe('Goonk')
})

it('keeps the displayed artwork during scenario loading and reuses it after confirmation', async () => {
  let scenarioPending = false
  const { menu, update } = mountLobby(
    castleSelect,
    initialChoice,
    () => scenarioPending,
  )
  const card = menu.querySelector('.lobby-choice-card')
  await vi.waitFor(() =>
    expect(card.querySelector('strong').textContent).toBe('Castle'),
  )
  const displayedArtwork = card.querySelector('figure')
  const decodeCount = HTMLImageElement.prototype.decode.mock.calls.length
  scenarioPending = true
  update(initialChoice)
  scenarioPending = false
  update(initialChoice)
  expect(card.querySelector('figure')).toBe(displayedArtwork)
  expect(HTMLImageElement.prototype.decode).toHaveBeenCalledTimes(decodeCount)
})

it('discards the pending castle picker when its native selector is removed', async () => {
  const { menu, update } = mountLobby(castleSelect)
  const card = menu.querySelector('.lobby-choice-card')
  const select = menu.querySelector('select')
  card.click()
  expect(card.getAttribute('aria-busy')).toBe('true')
  const dialog = menu.querySelector('dialog')
  card.click()
  select.closest('label').remove()
  update(initialChoice)
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
  expect(card.isConnected).toBe(false)
  expect(card.hasAttribute('aria-busy')).toBe(false)
  expect(dialog.open).toBe(false)
})

it('discards the pending castle picker when the engine disables the selector', async () => {
  const { menu, update } = mountLobby(castleSelect)
  const card = menu.querySelector('.lobby-choice-card')
  card.click()
  menu.querySelector('select').disabled = true
  update(initialChoice)
  await vi.waitFor(() => expect(card.hasAttribute('aria-busy')).toBe(false))
  expect(card.disabled).toBe(true)
  expect(menu.querySelector('dialog').open).toBe(false)
})

it('preserves one difficulty handler when the list is replaced by a native refresh', () => {
  const { menu, onChange, update } = mountLobby(
    '<label>Difficulty<select id="mobile-difficulty"><option value="0">Easy</option><option value="1">Normal</option></select></label>',
  )
  const select = menu.querySelector('select')
  const easy = menu.querySelector('[data-setup-choice][value="0"]')
  easy.dispatchEvent(new Event('change', { bubbles: true }))
  expect(onChange).not.toHaveBeenCalled()
  select.options[1].textContent = 'Classic'
  update(initialChoice)
  expect(easy.isConnected).toBe(false)
  const classic = menu.querySelector('[data-setup-choice][value="1"]')
  select.disabled = true
  classic.checked = true
  classic.dispatchEvent(new Event('change', { bubbles: true }))
  expect(onChange).not.toHaveBeenCalled()
  select.disabled = false
  classic.dispatchEvent(new Event('change', { bubbles: true }))
  expect(select.value).toBe('1')
  expect(onChange).toHaveBeenCalledOnce()
})

it('uses the available castle choice count for a map with incomplete multiplayer metadata', () => {
  const { menu } = mountLobby(
    '<label>Map<select id="mobile-map-select"><option value="1">Forest &amp; &lt;Mountains&gt; &quot;West&quot; &#39;East&#39;</option></select></label>',
    {
      mode: 'lobby',
      maps: [{ index: 1, players: 2, humanSeats: 2, width: 36, height: 36 }],
      lobbyHumanCount: 2,
    },
  )
  menu.querySelector('.lobby-choice-card').click()
  const row = menu.querySelector('[data-choice-value="1"]')
  expect(row.querySelector('.lobby-choice-name').textContent).toBe(
    'Forest & <Mountains> "West" \'East\'',
  )
  expect(row.querySelector('.lobby-map-meta').textContent).toContain('2')
})

it('keeps focus in the counter when its focused action reaches the limit', () => {
  const { menu, onChange } = mountLobby(
    '<label>Players<select data-custom-players><option value="2">Two</option><option value="3">Three</option><option value="4">Four</option></select></label>',
  )
  const counter = menu.querySelector('[data-setting="players"]')
  const increase = counter.querySelector('[data-counter="1"]')
  increase.focus()
  increase.click()
  expect(document.activeElement).toBe(increase)
  increase.click()
  expect(onChange).toHaveBeenCalledTimes(2)
  expect(increase.disabled).toBe(true)
  expect(document.activeElement).toBe(counter)
})

it('ignores a counter action after the engine removes its option', () => {
  const { menu, onChange, update } = mountLobby(
    '<label>Players<select data-custom-players><option value="2">Two</option><option value="3">Three</option></select></label>',
  )
  const select = menu.querySelector('select')
  const increase = menu.querySelector('[data-counter="1"]')
  expect(increase.disabled).toBe(false)
  select.options[1].remove()
  increase.click()
  expect(onChange).not.toHaveBeenCalled()
  expect(select.value).toBe('2')
  update(initialChoice)
  expect(menu.querySelector('[data-counter="1"]').disabled).toBe(true)
})

it('keeps the scenario picker usable while awaiting map metadata', () => {
  const { menu, update } = mountLobby(
    '<label>Map<select id="mobile-map-select"><option value="1">First map</option></select></label>',
    { mode: 'lobby' },
  )
  const card = menu.querySelector('.lobby-choice-card')
  card.click()
  const dialog = menu.querySelector('dialog')
  expect(dialog.open).toBe(true)
  expect(dialog.querySelector('.lobby-choice-name').textContent).toBe(
    'First map',
  )
  expect(dialog.querySelector('.lobby-map-meta')).toBeNull()
  dialog.querySelector('[data-picker-back]').click()
  menu.querySelector('select').replaceChildren()
  update({ mode: 'lobby' })
  expect(card.querySelector('strong').textContent).toBe('Choose a scenario')
  expect(card.disabled).toBe(true)
})
