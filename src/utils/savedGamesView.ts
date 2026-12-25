import { savedGameTitle } from '../browser/scenario-title.mjs'
import type { SavedGame } from '../browser/engine/saved-games-schema.mjs'
import type { SavedGamesScreenState } from '../browser/saved-games.types.mjs'
import type { SavedGamesView, SavesProgress } from './savedGamesView.types'

const SOLO_AUTOSAVE = /^saves[\\/]goonk-auto(?:\.vsgm1)?$/iu

function nameOf(save: SavedGame | undefined, fallback = ''): string {
  return savedGameTitle(save ?? { name: fallback })
}

function readProgress(
  { saves, requestedIndex }: SavedGamesScreenState,
  deleting: boolean,
): SavesProgress {
  const { lobbyReady, mapsLoading, selectedMap } = saves

  const awaitsFirstMap = mapsLoading && !selectedMap

  if (!lobbyReady || awaitsFirstMap) {
    return 'loading'
  }

  if (requestedIndex !== null) {
    return 'selecting'
  }

  if (!selectedMap) {
    return 'empty'
  }

  return deleting ? 'deleting' : 'ready'
}

export function savedGamesView(
  screen: SavedGamesScreenState,
  deleting: boolean,
): SavedGamesView {
  const { saves, requestedIndex } = screen
  const { maps = [], selectedIndex, selectedMap, lobbyReady } = saves
  const selected = maps.find(({ index }) => index === selectedIndex)
  const requested = maps.find(({ index }) => index === requestedIndex)
  const progress = readProgress(screen, deleting)
  const busy = progress === 'loading' || progress === 'selecting'

  const selectedName = nameOf(selected, selectedMap)
  const shownName = nameOf(requested ?? selected, selectedMap)
  const locked = deleting || requestedIndex !== null || !lobbyReady
  const autosaveSelected =
    requestedIndex === null && SOLO_AUTOSAVE.test(selected?.file ?? '')

  return {
    saves: maps,
    selectedIndex,
    selectedName,
    shownName,
    progress,
    busy,
    locked,
    autosaveSelected,
  }
}
