import { drawSiegeSheet } from './battle-siege-sheet.mjs'
import { siegePictures } from './engine/engine-pictures.mjs'
function siegeCell({ x: across, y: away, wallPart, wallState, kind }) {
  const part = Number(wallPart)
  const strength = Number(wallState)
  const isOpen = kind === 0
  return { x: across, y: away, part, strength, isOpen }
}
export function createSiegeReading() {
  let sheet
  function forget() {
    sheet = undefined
  }
  function read(state, isWide) {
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
