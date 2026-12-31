import { itemBox } from './item-box.mjs'
import type {
  FadeScene,
  Opacities,
  ScreenBox,
} from '../contracts/maths.types.mjs'
import type { SceneItem } from '../contracts/relief.types.mjs'

const HIDDEN_OPACITY = 0.14
const OVERLAP_SHARE = 0.12
const FADE_SPEED = 7

function overlapAcross(coverBox: ScreenBox, hiddenBox: ScreenBox): number {
  const leftEdge = Math.max(coverBox.left, hiddenBox.left)
  const rightEdge = Math.min(coverBox.right, hiddenBox.right)

  return rightEdge - leftEdge
}

function overlapUpward(coverBox: ScreenBox, hiddenBox: ScreenBox): number {
  const topEdge = Math.max(coverBox.top, hiddenBox.top)
  const bottomEdge = Math.min(coverBox.bottom, hiddenBox.bottom)

  return bottomEdge - topEdge
}

export function coversBox(coverBox: ScreenBox, hiddenBox: ScreenBox): boolean {
  if (coverBox.distance >= hiddenBox.distance) {
    return false
  }

  const acrossOverlap = overlapAcross(coverBox, hiddenBox)
  const upwardOverlap = overlapUpward(coverBox, hiddenBox)
  const acrossSpan = hiddenBox.right - hiddenBox.left
  const upwardSpan = hiddenBox.bottom - hiddenBox.top
  const acrossEnough = acrossOverlap > OVERLAP_SHARE * acrossSpan
  const upwardEnough = upwardOverlap > OVERLAP_SHARE * upwardSpan

  return acrossEnough && upwardEnough
}

function hidesTarget(
  screenBox: ScreenBox | undefined,
  targetBoxes: readonly ScreenBox[],
): boolean {
  if (screenBox === undefined) {
    return false
  }

  for (const targetBox of targetBoxes) {
    if (coversBox(screenBox, targetBox)) {
      return true
    }
  }

  return false
}

function targetOf(
  scene: FadeScene,
  sceneItem: SceneItem,
  screenBox: ScreenBox | undefined,
  targetBoxes: readonly ScreenBox[],
): number {
  if (scene.alwaysVisible.includes(sceneItem.name)) {
    return 1
  }

  if (hidesTarget(screenBox, targetBoxes)) {
    return HIDDEN_OPACITY
  }

  return 1
}

function fades(before: number, target: number, elapsed: number): number {
  const blend = 1 - Math.exp(-elapsed * FADE_SPEED)

  return before + (target - before) * blend
}

export function fadeHidden(
  scene: FadeScene,
  previous: Opacities,
  elapsed: number,
): Opacities {
  const boxes = new Map<string, ScreenBox>()
  const targetBoxes: ScreenBox[] = []

  for (const sceneItem of scene.items) {
    const screenBox = itemBox(sceneItem, scene.camera)
    if (screenBox === undefined) {
      continue
    }

    boxes.set(sceneItem.name, screenBox)
    const stays = scene.alwaysVisible.includes(sceneItem.name)
    if (stays) {
      targetBoxes.push(screenBox)
    }
  }

  const result = new Map<string, number>()

  for (const sceneItem of scene.items) {
    const screenBox = boxes.get(sceneItem.name)
    const target = targetOf(scene, sceneItem, screenBox, targetBoxes)
    const before = previous.get(sceneItem.name) ?? 1
    const opacity = fades(before, target, elapsed)
    result.set(sceneItem.name, opacity)
  }

  return result
}
