import { screen, userEvent, within } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { requestDialogCancel } from './browser-signal-fixtures.mjs'
import {
  holdArtwork,
  initialChoice,
  mountLobby,
} from './lobby-choices-fixtures.mjs'
import { editUnrelatedField } from './mobile-user-fixtures.mjs'

const choicePicker = () => screen.getByRole('dialog')
const lobbyCard = (name) => screen.getByRole('button', { name })
const busyState = (element) =>
  element.closest('[aria-busy]').getAttribute('aria-busy')

it('keeps difficulty radios mounted while the engine confirms a choice', async () => {
  localeSession.language = 'fr'
  const { onChange, update } = mountLobby(
    '<label>Difficulté<select id="mobile-difficulty"><option value="0">Facile</option><option value="1">Normal</option><option value="2" disabled>Difficile</option></select></label>',
  )
  const difficulty = screen.getByRole('combobox', { name: /Difficulté/u })
  const normal = screen.getByRole('radio', { name: 'Normal' })
  expect(screen.getByText('Une aventure tranquille')).toBeTruthy()
  expect(screen.getByRole('radio', { name: 'Difficile' }).disabled).toBe(true)
  await userEvent.click(normal)
  expect(difficulty.value).toBe('1')
  expect(onChange).toHaveBeenCalledOnce()
  expect(screen.getByText('Le défi classique')).toBeTruthy()
  expect(screen.queryByText('Une aventure tranquille')).toBeNull()
  difficulty.disabled = true
  difficulty.dataset.updating = 'true'
  update(initialChoice)
  expect(screen.getByRole('radio', { name: 'Normal' })).toBe(normal)
  expect(normal.disabled).toBe(true)
  expect(busyState(normal)).toBe('true')
})

it('keeps player counts inside the choices accepted by the source control', async () => {
  localeSession.language = 'en'
  const { onChange, update } = mountLobby(
    '<label>Players<select data-custom-players><option value="2">Two</option><option value="3">Three</option></select></label><label>Humans<select data-custom-humans><option value="1">One</option><option value="2">Two</option></select></label>',
  )
  const [players, humans] = screen.getAllByRole('status')
  const increase = screen.getByRole('button', { name: 'Increase Players' })
  expect(players.closest('[data-setting]').dataset.setting).toBe('players')
  expect(humans.closest('[data-setting]').dataset.setting).toBe('humans')
  expect(players.textContent).toBe('2New map players')
  expect(
    screen.getByRole('button', { name: 'Decrease Players' }).disabled,
  ).toBe(true)
  await userEvent.click(increase)
  expect(players.textContent).toBe('3New map players')
  expect(onChange).toHaveBeenCalledOnce()
  expect(increase.disabled).toBe(true)
  localeSession.language = 'fr'
  update(initialChoice)
  expect(within(humans).getByText('Joueurs humains')).toBeTruthy()
  expect(
    within(players).getByText('Joueurs sur la nouvelle carte'),
  ).toBeTruthy()
  expect(
    screen.getAllByRole('button').map((button) => button.ariaLabel),
  ).toEqual([
    'Diminuer le nombre de joueurs',
    'Augmenter le nombre de joueurs',
    'Diminuer le nombre de joueurs humains',
    'Augmenter le nombre de joueurs humains',
  ])
})

it('opens the map picker, applies a selected map and switches to saved games', async () => {
  const { onChange, update } = mountLobby(
    '<label>Map<select id="mobile-map-select"><option value="1">First map</option><option value="2">Second map</option></select></label>',
  )
  const card = lobbyCard(/First map/u)
  await userEvent.click(card)
  const dialog = screen.getByRole('dialog', { name: 'Adventure map' })
  expect(
    within(dialog).getByRole('heading', { name: 'Adventure map' }),
  ).toBeTruthy()
  await userEvent.click(
    within(dialog).getByRole('button', { name: 'Second map' }),
  )
  expect(screen.getByRole('combobox', { name: /Map/u }).value).toBe('2')
  expect(onChange).toHaveBeenCalledOnce()
  expect(screen.queryByRole('dialog')).toBeNull()
  update({ mode: 'load' })
  expect(within(card).getByText('Saved adventure')).toBeTruthy()
  await userEvent.click(card)
  expect(choicePicker()).toBe(dialog)
  expect(
    within(dialog).getByRole('heading', { name: 'Saved game' }),
  ).toBeTruthy()
  update({ mode: 'map' })
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('waits for castle artwork before opening and discards an opening after leaving the lobby', async () => {
  const artwork = holdArtwork()
  const { onChange, update } = mountLobby(
    '<label>Castle<select id="mobile-faction-select"><option value="0">Castle</option><option value="9">Goonk</option></select></label>',
    {
      ...initialChoice,
      factions: [
        { id: 0, key: 'core:castle' },
        { id: 9, key: 'goonk:goonk' },
      ],
    },
  )
  const card = lobbyCard(/Choose castle/u)
  await userEvent.click(card)
  expect(card.getAttribute('aria-busy')).toBe('true')
  expect(screen.queryByRole('dialog')).toBeNull()
  artwork.release()
  const dialog = await screen.findByRole('dialog')
  expect(
    within(dialog).getByRole('button', { name: 'Castle', pressed: true }),
  ).toBeTruthy()
  await userEvent.click(within(dialog).getByRole('button', { name: 'Goonk' }))
  expect(screen.getByRole('combobox', { name: /Castle/u }).value).toBe('9')
  expect(onChange).toHaveBeenCalledOnce()
  const late = holdArtwork()
  await userEvent.click(card)
  expect(card.getAttribute('aria-busy')).toBe('true')
  update({ mode: 'map' })
  late.release()
  await Promise.resolve()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(card.hasAttribute('aria-busy')).toBe(false)
})

it('shows native map metadata and leaves unavailable maps unselectable', async () => {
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
  const { onChange, update } = mountLobby(
    '<label>Map<select id="mobile-map-select"><option value="1">Forêt &amp; montagnes</option><option value="2" disabled>Indisponible</option></select></label>',
    state,
  )
  const card = lobbyCard(/Browse maps/u)
  expect(within(card).getByText(/Faction au choix \(1\/2\)/u)).toBeTruthy()
  expect(within(card).getByText('Forêt & montagnes')).toBeTruthy()
  await userEvent.click(card)
  const dialog = choicePicker()
  expect(within(dialog).getByText(/2 humains/u)).toBeTruthy()
  const unavailable = within(dialog).getByRole('button', {
    name: 'Indisponible',
  })
  expect(unavailable.disabled).toBe(true)
  await userEvent.click(unavailable)
  expect(onChange).not.toHaveBeenCalled()
  await userEvent.click(within(dialog).getByRole('button', { name: 'Fermer' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  update({
    ...state,
    customMap: true,
    selectedMap: 'Ma carte',
    customMapOptions: { size: 108, players: 6 },
  })
  expect(within(card).getByText('L · 6 joueurs')).toBeTruthy()
  expect(within(card).getByText('Ma carte')).toBeTruthy()
  const select = screen.getByRole('combobox', { name: /Map/u })
  select.dataset.updating = 'true'
  update(state)
  expect(within(card).getByText('Selecting scenario…')).toBeTruthy()
  select.replaceChildren()
  update({ mode: 'load' })
  expect(within(card).getByText('Loading scenarios…')).toBeTruthy()
  expect(card.disabled).toBe(true)
})

it('uses player-specific faction art and updates its title without a second decode', async () => {
  let pending = true
  const { update } = mountLobby(
    '<label><span class="lobby-player-label">Rouge</span><select data-player-castle="1"><option value="9">Goonk</option></select></label>',
    {
      ...initialChoice,
      players: [{ color: 1, factions: [{ id: 9, key: 'goonk:goonk' }] }],
    },
    () => pending,
  )
  const card = lobbyCard(/Choose castle/u)
  const colour = screen.getByRole('heading', { name: 'Rouge' }).firstChild
  expect(colour.dataset.playerColour).toBe('1')
  expect(within(card).queryByAltText('')).toBeNull()
  pending = false
  update(initialChoice)
  expect(await within(card).findByText('Goonk')).toBeTruthy()
  const select = screen.getByRole('combobox', { name: /Rouge/u })
  select.options[0].textContent = 'Château Goonk'
  update(initialChoice)
  expect(within(card).getByText('Château Goonk')).toBeTruthy()
  select.closest('label').remove()
  update({ mode: 'map' })
  expect(card.isConnected).toBe(false)
})

it('retains the configured size and income choices as native radios', async () => {
  const { onChange, update } = mountLobby(
    '<label>Size<select data-custom-size><option value="36">Small</option><option value="72">Medium</option></select></label><label>Income<select data-player-income="6"><option value="0">Normal</option><option value="1">Increased</option></select></label>',
  )
  const medium = screen.getByRole('radio', { name: 'Medium' })
  expect(medium.closest('[data-setting]').dataset.setting).toBe('size')
  await editUnrelatedField(userEvent.setup(), medium.closest('[data-setting]'))
  expect(onChange).not.toHaveBeenCalled()
  await userEvent.click(medium)
  expect(screen.getByRole('combobox', { name: /Size/u }).value).toBe('72')
  expect(onChange).toHaveBeenCalledOnce()
  const income = screen.getByRole('radiogroup', { name: 'Income' })
  expect(income.closest('[data-setting]').dataset.setting).toBe('income-6')
  expect(within(income).getByRole('radio', { checked: true }).value).toBe('0')
  const incomeLabel = screen
    .getByRole('combobox', { name: /Income/u })
    .closest('label')
  incomeLabel.hidden = true
  update(initialChoice)
  update(initialChoice)
  expect(income.isConnected).toBe(false)
  incomeLabel.hidden = false
  update(initialChoice)
  expect(incomeLabel.nextSibling.contains(income)).toBe(true)
  expect(screen.getByLabelText('Normal').checked).toBe(true)
})

it('closes the map picker when its native select is removed by a lobby refresh', async () => {
  const { update } = mountLobby(
    '<label>Map<select id="mobile-map-select"><option value="1">First map</option></select></label>',
    {
      mode: 'lobby',
      maps: [
        { index: 1, players: 2, width: 36, height: 36, castleChoice: false },
      ],
    },
  )
  const card = lobbyCard(/First map/u)
  await userEvent.click(card)
  expect(choicePicker().open).toBe(true)
  screen.getByLabelText(/^Map/u).closest('label').remove()
  update(initialChoice)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(card.isConnected).toBe(false)
  expect(screen.queryByRole('button', { name: /map/iu })).toBeNull()
})

it('allows a castle choice when artwork fails to decode', async () => {
  HTMLImageElement.prototype.decode = vi
    .fn()
    .mockRejectedValue(new Error('offline'))
  const { onChange } = mountLobby(
    '<label>Castle<select id="mobile-faction-select"><option value="0">Castle</option><option value="9">Goonk</option></select></label>',
  )
  const card = await screen.findByRole('button', { name: /Choose castle/u })
  await vi.waitFor(() =>
    expect(screen.getByRole('button', { name: /factionCastle/u })).toBe(card),
  )
  expect(screen.queryByAltText('')).toBeNull()
  await userEvent.click(card)
  const dialog = await screen.findByRole('dialog')
  const choice = screen.getByRole('button', { name: 'Goonk' })
  expect(screen.queryByAltText('')).toBeNull()
  requestDialogCancel(dialog)
  await userEvent.click(choice)
  expect(onChange).not.toHaveBeenCalled()
  dialog.close()
  await userEvent.click(card)
  await screen.findByRole('dialog')
  await userEvent.click(screen.getByRole('button', { name: 'Goonk' }))
  expect(onChange).toHaveBeenCalledOnce()
})
