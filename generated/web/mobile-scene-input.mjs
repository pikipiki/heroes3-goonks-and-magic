import { scenePoint } from './mobile-layout.mjs'
import { connectSceneGestures } from './scene-gestures.mjs'
export function projectMobileTouch(local, layout, vertical) {
  if (vertical) {
    return vertical.pick(local) || vertical.unproject(local)
  }
  return layout ? scenePoint(local.x, local.y, layout) : null
}
export function connectMobileSceneInput(input) {
  function acceptsTouch() {
    if (input.verticalActive()) {
      input.paintPortrait()
    }
    return !input.blocksBattleTouch()
  }
  function canPinch() {
    return !input.inBattle()
  }
  function canDrag() {
    return !input.verticalActive()
  }
  const options = { ...input, acceptsTouch, canPinch, canDrag }
  return connectSceneGestures(options)
}
