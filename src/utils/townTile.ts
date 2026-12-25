import { factionArtPaths } from '../browser/faction-art.mjs'
import type { LobbyFaction } from '../browser/engine/lobby-schema.mjs'
import type { LoadedPictures } from '../browser/picture-library.types.mjs'
import type { TownTile } from './townTile.types'

export function townPictures(
  towns: readonly LobbyFaction[],
): readonly string[] {
  return towns.flatMap(factionArtPaths)
}

export function readTownTile(
  town: LobbyFaction,
  pictures: LoadedPictures,
): TownTile {
  function unlessMissing(path: string): string | null {
    return pictures.get(path) === false ? null : path
  }

  const [backdrop, crest] = factionArtPaths(town)

  const shownBackdrop = unlessMissing(backdrop)
  const shownCrest = unlessMissing(crest)

  return {
    id: town.id,
    name: town.name,
    backdrop: shownBackdrop,
    crest: shownCrest,
  }
}

export function isTownReady(
  town: LobbyFaction,
  pictures: LoadedPictures,
): boolean {
  return factionArtPaths(town).every((path) => pictures.has(path))
}
