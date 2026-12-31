import { drawSiegeSheet } from './battle-siege-sheet.mjs'
import { siegePictures } from './engine/engine-pictures.mjs'
import type { SiegeReader } from './battle-siege-sheet.types.mjs'
import type { BattleCell, BattleState } from './battle-state.mjs'
import type {
  SiegeCell,
  SiegeReading,
} from './relief/contracts/siege.types.mjs'

function siegeCell({
  x: across,
  y: away,
  wallPart,
  wallState,
  kind,
}: BattleCell): SiegeCell {
  const part = Number(wallPart)
  const strength = Number(wallState)
  const isOpen = kind === 0

  return { x: across, y: away, part, strength, isOpen }
}

export function createSiegeReading(): SiegeReader {
  let sheet: HTMLCanvasElement | undefined

  function forget(): void {
    sheet = undefined
  }

  function read(state: BattleState, isWide: boolean): SiegeReading | undefined {
    const { atlas, pieces } = siegePictures()
    const walls = state.battleCells?.filter(({ siegeWall }) => siegeWall) ?? []

    if (!atlas) {
      forget()

      return undefined
    }

    const cells = walls.map(siegeCell)

    if (isWide) {
      const picture = { picture: atlas, version: atlas }

      return { cells, picture, drawn: pieces }
    }

    sheet ??= drawSiegeSheet(atlas, pieces)

    if (!sheet) {
      return undefined
    }

    const picture = { picture: sheet, version: sheet }

    return { cells, picture, drawn: undefined }
  }

  return { forget, read }
}
