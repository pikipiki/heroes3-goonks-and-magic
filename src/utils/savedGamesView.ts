import { savedGameTitle } from '../browser/scenario-title.mjs'
import type { SavedGame } from '../browser/engine/saved-games-schema.mjs'
import type { SavedGamesScreenState } from '../browser/saved-games.mjs'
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

  if (!lobbyReady || (mapsLoading && !selectedMap)) {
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

  return {
    saves: maps,
    selectedIndex,
    selectedName: nameOf(selected, selectedMap),
    shownName: nameOf(requested ?? selected, selectedMap),
    progress,
    busy,
    locked: deleting || requestedIndex !== null || !lobbyReady,
    autosaveSelected:
      requestedIndex === null && SOLO_AUTOSAVE.test(selected?.file ?? ''),
  }
}
