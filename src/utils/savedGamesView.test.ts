import { beforeEach, expect, it } from 'vitest'
import { localeSession } from '../browser/locale-state.mjs'
import { savedGamesView } from './savedGamesView'
import type { SavedGamesState } from '../browser/engine/saved-games-schema.mjs'

const DRAGON_PASS = { index: 0, name: 'Castle', scenario: 'Dragon Pass' }
const AUTOSAVE = { index: 1, name: 'Autosave', file: 'Saves/Goonk-auto' }

const OPENED: SavedGamesState = {
  lobbyReady: true,
  maps: [DRAGON_PASS, AUTOSAVE],
  selectedIndex: 0,
  selectedMap: 'Castle',
}

beforeEach(() => {
  localeSession.language = 'en'
})

it('is ready once the engine has selected a save', () => {
  const view = savedGamesView({ saves: OPENED, requestedIndex: null }, false)

  expect(view).toMatchObject({
    progress: 'ready',
    selectedName: 'Dragon Pass · Castle',
    shownName: 'Dragon Pass · Castle',
    busy: false,
    locked: false,
    autosaveSelected: false,
  })
})

it('shows the requested save while the engine still holds the previous one', () => {
  const view = savedGamesView({ saves: OPENED, requestedIndex: 1 }, false)

  expect(view).toMatchObject({
    progress: 'selecting',
    selectedName: 'Dragon Pass · Castle',
    shownName: 'Autosave',
    busy: true,
    locked: true,
  })
})

it('recognises the selected solo autosave', () => {
  const saves = { ...OPENED, selectedIndex: 1, selectedMap: 'Autosave' }

  const settled = savedGamesView({ saves, requestedIndex: null }, false)
  const leaving = savedGamesView({ saves, requestedIndex: 0 }, false)

  expect(settled.autosaveSelected).toBe(true)
  expect(leaving.autosaveSelected).toBe(false)
})

it('names a selected save that the list does not contain', () => {
  const saves = { ...OPENED, maps: [], selectedIndex: 4 }

  expect(
    savedGamesView({ saves, requestedIndex: null }, false).selectedName,
  ).toBe('Castle')
})

it('locks the screen while the autosave is being deleted', () => {
  const view = savedGamesView({ saves: OPENED, requestedIndex: null }, true)

  expect(view).toMatchObject({ progress: 'deleting', locked: true })
})

it.each([
  { saves: {}, progress: 'loading' },
  { saves: { lobbyReady: true, mapsLoading: true }, progress: 'loading' },
  { saves: { lobbyReady: true }, progress: 'empty' },
])('reports $progress before any save is selected', ({ saves, progress }) => {
  const view = savedGamesView({ saves, requestedIndex: null }, false)

  expect(view).toMatchObject({ progress, saves: [], selectedName: '' })
})
