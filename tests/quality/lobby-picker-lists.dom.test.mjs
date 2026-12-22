import { screen, userEvent } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { mountLobby } from './lobby-choices-fixtures.mjs'

const mapSelect =
  '<label>Map<select id="mobile-map-select"><option value="1">Arrogance</option><option value="2">Barbarian Breakout</option><option value="3">Crimson Isle</option></select></label>'
const lobby = {
  mode: 'lobby',
  maps: [1, 2, 3].map((index) => ({ index, players: 2, width: 36 })),
}

async function openPicker() {
  localeSession.language = 'en'
  const view = mountLobby(mapSelect, lobby)
  await userEvent.click(screen.getByRole('button', { name: /Arrogance/u }))
  return { ...view, search: screen.getByRole('searchbox') }
}

it('mounts only matching maps, keeps their buttons and restores the order', async () => {
  const { search } = await openPicker()
  const kept = screen.getByRole('button', { name: /Barbarian/u })
  await userEvent.type(search, 'bar')
  expect(screen.queryByRole('button', { name: /Crimson/u })).toBeNull()
  expect(screen.getByRole('button', { name: /Barbarian/u })).toBe(kept)
  await userEvent.clear(search)
  const names = screen
    .getAllByText(/^(?:Arrogance|Barbarian Breakout|Crimson Isle)$/u)
    .slice(-3)
  expect(names.map((name) => name.textContent)).toEqual([
    'Arrogance',
    'Barbarian Breakout',
    'Crimson Isle',
  ])
})

it('selects a map that was filtered out before', async () => {
  const { search, onChange } = await openPicker()
  await userEvent.type(search, 'bar')
  await userEvent.clear(search)
  await userEvent.click(screen.getByRole('button', { name: /Crimson/u }))
  expect(onChange).toHaveBeenCalledOnce()
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('shows no search field for castles and drops only the missing artwork', async () => {
  localeSession.language = 'en'
  HTMLImageElement.prototype.decode = vi.fn(function decode() {
    return this.getAttribute('src')?.includes('stone') ||
      this.src.includes('stone')
      ? Promise.reject(new Error('missing'))
      : Promise.resolve()
  })
  mountLobby(
    '<label>Castle<select id="mobile-faction-select"><option value="0">Castle</option><option value="9">Goonk</option></select></label>',
  )
  const card = await screen.findByRole('button', { name: /Castle/u })
  await userEvent.click(card)
  await screen.findByRole('dialog')
  expect(screen.queryByRole('searchbox')).toBeNull()
  const sources = screen
    .getAllByAltText('')
    .map((image) => image.getAttribute('src'))
  expect(sources).toEqual(sources.map(() => './web/h3-theme/town-fort.png'))
})
