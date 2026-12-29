import { paintVerticalBattle } from './battle-vertical.mjs'
import {
  battlePictures,
  battleSpriteBounds,
} from './engine/engine-pictures.mjs'
export function paintMobilePortraitBattle({
  scene,
  context,
  size,
  state,
  selected,
  director,
  tracking,
}) {
  const width = scene.clientWidth
  const height = scene.clientHeight
  if (!width || !height) {
    return null
  }
  const ratio = Math.min(devicePixelRatio || 1, 2)
  const pixels = size.fit(scene, width, height, ratio)
  context.setTransform(pixels.x, 0, 0, pixels.y, 0, 0)
  const pictures = battlePictures()
  return paintVerticalBattle(
    context,
    width,
    height,
    state,
    selected,
    pictures.planes,
    pictures.atlas,
    pictures.cells,
    battleSpriteBounds(),
    tracking || director.frame(state, selected),
  )
}
