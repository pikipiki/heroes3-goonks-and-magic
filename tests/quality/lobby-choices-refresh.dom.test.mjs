import { screen, userEvent, within } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import {
  holdArtwork,
  initialChoice,
  mountLobby,
} from './lobby-choices-fixtures.mjs'

const castleSelect =
  '<label>Castle<select id="mobile-faction-select"><option value="0">Castle</option><option value="9">Goonk</option></select></label>'

const choiceCard = () =>
  screen.getByRole('button', { name: /Choose castle|Browse maps|scenario/u })
const cardTitle = (name) => within(choiceCard()).queryByText(name)
const artwork = () => within(choiceCard()).queryByRole('figure')
const nativeField = (name) =>
  screen.getByLabelText(name, { selector: 'select' })
const picker = () => screen.queryByRole('dialog')

it('keeps the most recent faction illustration when an older decode finishes last', async () => {
  const earlierArtwork = holdArtwork()
  const state = {
    ...initialChoice,
    factions: [
      { id: 0, key: 'core:castle' },
      { id: 9, key: 'goonk:goonk' },
    ],
  }
  const { update } = mountLobby(castleSelect, state)
  HTMLImageElement.prototype.decode = vi.fn().mockResolvedValue()
  nativeField(/^Castle/u).value = '9'
  update(state)
  await vi.waitFor(() => expect(cardTitle('Goonk')).not.toBeNull())
  const currentArtwork = artwork()
  expect(currentArtwork).not.toBeNull()
  earlierArtwork.release()
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
  expect(artwork()).toBe(currentArtwork)
  expect(cardTitle('Goonk')).not.toBeNull()
})

it('keeps the displayed artwork during scenario loading and reuses it after confirmation', async () => {
  let scenarioPending = false
  const { update } = mountLobby(
    castleSelect,
    initialChoice,
    () => scenarioPending,
  )
  await vi.waitFor(() => expect(cardTitle('Castle')).not.toBeNull())
  const displayedArtwork = artwork()
  expect(displayedArtwork).not.toBeNull()
  const decodeCount = HTMLImageElement.prototype.decode.mock.calls.length
  scenarioPending = true
  update(initialChoice)
  scenarioPending = false
  update(initialChoice)
  expect(artwork()).toBe(displayedArtwork)
  expect(HTMLImageElement.prototype.decode).toHaveBeenCalledTimes(decodeCount)
})

it('discards the pending castle picker when its native selector is removed', async () => {
  const heldArtwork = holdArtwork()
  const { update } = mountLobby(castleSelect)
  const card = choiceCard()
  await userEvent.click(card)
  expect(card.getAttribute('aria-busy')).toBe('true')
  await userEvent.click(card)
  nativeField(/^Castle/u)
    .closest('label')
    .remove()
  update(initialChoice)
  expect(card.hasAttribute('aria-busy')).toBe(false)
  heldArtwork.release()
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
  expect(card.isConnected).toBe(false)
  expect(picker()).toBeNull()
})

it('discards the pending castle picker when the engine disables the selector', async () => {
  const heldArtwork = holdArtwork()
  const { update } = mountLobby(castleSelect)
  const card = choiceCard()
  await userEvent.click(card)
  nativeField(/^Castle/u).disabled = true
  update(initialChoice)
  heldArtwork.release()
  await vi.waitFor(() => expect(card.hasAttribute('aria-busy')).toBe(false))
  expect(card.disabled).toBe(true)
  expect(picker()).toBeNull()
})

it('preserves one difficulty handler when the list is replaced by a native refresh', async () => {
  const { onChange, update } = mountLobby(
    '<label>Difficulty<select id="mobile-difficulty"><option value="0">Easy</option><option value="1">Normal</option></select></label>',
  )
  const select = nativeField(/^Difficulty/u)
  const easy = screen.getByRole('radio', { name: 'Easy' })
  expect(easy.checked).toBe(true)
  await userEvent.click(easy)
  expect(onChange).not.toHaveBeenCalled()
  select.options[1].textContent = 'Classic'
  update(initialChoice)
  expect(easy.isConnected).toBe(false)
  const classic = screen.getByRole('radio', { name: 'Classic' })
  select.disabled = true
  classic.click()
  expect(classic.checked).toBe(true)
  expect(select.value).toBe('0')
  expect(onChange).not.toHaveBeenCalled()
  select.disabled = false
  update(initialChoice)
  await userEvent.click(screen.getByRole('radio', { name: 'Classic' }))
  expect(select.value).toBe('1')
  expect(onChange).toHaveBeenCalledOnce()
})

it('uses the available castle choice count for a map with incomplete multiplayer metadata', async () => {
  mountLobby(
    '<label>Map<select id="mobile-map-select"><option value="1">Forest &amp; &lt;Mountains&gt; &quot;West&quot; &#39;East&#39;</option></select></label>',
    {
      mode: 'lobby',
      maps: [{ index: 1, players: 2, humanSeats: 2, width: 36, height: 36 }],
      lobbyHumanCount: 2,
    },
  )
  await userEvent.click(choiceCard())
  const row = within(picker()).getByRole('button', { name: /Mountains/u })
  expect(
    within(row).getByText('Forest & <Mountains> "West" \'East\''),
  ).toBeTruthy()
  expect(row.textContent).toContain('2')
})

it('keeps focus in the counter when its focused action reaches the limit', async () => {
  const { onChange } = mountLobby(
    '<label>Players<select data-custom-players><option value="2">Two</option><option value="3">Three</option><option value="4">Four</option></select></label>',
  )
  const increase = screen.getByRole('button', { name: /^Increase/u })
  const counter = increase.closest('[data-setting]')
  expect(counter.dataset.setting).toBe('players')
  await userEvent.click(increase)
  expect(document.activeElement).toBe(increase)
  await userEvent.click(increase)
  expect(onChange).toHaveBeenCalledTimes(2)
  expect(increase.disabled).toBe(true)
  expect(document.activeElement).toBe(counter)
})

it('ignores a counter action after the engine removes its option', async () => {
  const { onChange, update } = mountLobby(
    '<label>Players<select data-custom-players><option value="2">Two</option><option value="3">Three</option></select></label>',
  )
  const select = nativeField(/^Players/u)
  const increase = screen.getByRole('button', { name: /^Increase/u })
  expect(increase.disabled).toBe(false)
  select.options[1].remove()
  await userEvent.click(increase)
  expect(onChange).not.toHaveBeenCalled()
  expect(select.value).toBe('2')
  update(initialChoice)
  expect(screen.getByRole('button', { name: /^Increase/u }).disabled).toBe(true)
})

it('keeps the scenario picker usable while awaiting map metadata', async () => {
  const { update } = mountLobby(
    '<label>Map<select id="mobile-map-select"><option value="1">First map</option></select></label>',
    { mode: 'lobby' },
  )
  const card = choiceCard()
  await userEvent.click(card)
  expect(picker().open).toBe(true)
  const row = within(picker()).getByRole('button', { name: /First map/u })
  expect(row.textContent).toBe('First map')
  await userEvent.click(within(picker()).getByRole('button', { name: 'Back' }))
  nativeField(/^Map/u).replaceChildren()
  update({ mode: 'lobby' })
  expect(within(card).getByText('Choose a scenario')).toBeTruthy()
  expect(card.disabled).toBe(true)
})
