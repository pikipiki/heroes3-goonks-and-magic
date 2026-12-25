import { factionArtPaths } from '../browser/faction-art.mjs'
import type { LobbyFaction } from '../browser/engine/lobby-schema.mjs'
import type { LoadedPictures } from '../browser/picture-library.mjs'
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

  return {
    id: town.id,
    name: town.name,
    backdrop: unlessMissing(backdrop),
    crest: unlessMissing(crest),
  }
}

export function isTownReady(
  town: LobbyFaction,
  pictures: LoadedPictures,
): boolean {
  return factionArtPaths(town).every((path) => pictures.has(path))
}
