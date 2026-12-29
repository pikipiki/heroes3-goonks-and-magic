import { scenePoint } from './mobile-layout.mjs'
import { connectSceneGestures } from './scene-gestures.mjs'

import type { VerticalGeometry } from './battle-vertical.mjs'
import type { FittedLayout, LayoutPoint } from './mobile-layout.mjs'
import type { SceneGestures } from './scene-gestures.mjs'
import type { MobileSceneInput } from './mobile-scene-input.types.mjs'

export function projectMobileTouch(
  local: LayoutPoint,
  layout: FittedLayout | null,
  vertical?: VerticalGeometry | null,
): LayoutPoint | null {
  if (vertical) {
    return vertical.pick(local) || vertical.unproject(local)
  }

  return layout ? scenePoint(local.x, local.y, layout) : null
}

export function connectMobileSceneInput(
  input: MobileSceneInput,
): SceneGestures {
  function acceptsTouch(): boolean {
    if (input.verticalActive()) {
      input.paintPortrait()
    }

    return !input.blocksBattleTouch()
  }

  function canPinch(): boolean {
    return !input.inBattle()
  }

  function canDrag(): boolean {
    return !input.verticalActive()
  }

  const options = { ...input, acceptsTouch, canPinch, canDrag }

  return connectSceneGestures(options)
}
