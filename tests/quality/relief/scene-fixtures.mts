import type {
  CameraFrame,
  SceneItem,
} from '../../../src/browser/relief/contracts/relief.types.mts'

export const FRONT_CAMERA: CameraFrame = {
  place: [0, 0, 0],
  right: [1, 0, 0],
  upward: [0, 1, 0],
  forward: [0, 0, 1],
  lens: { x: 1, y: 1 },
  shift: { x: 0, y: 0 },
}

const TROOP: SceneItem = {
  name: 'troop',
  place: [0, 0, 100],
  scale: 1,
  picture: 'troop',
  area: { x: 0, y: 0, w: 20, h: 40 },
  mirrored: false,
  opacity: 1,
  outline: 0,
}

export function sceneItem(changes: Partial<SceneItem>): SceneItem {
  return { ...TROOP, ...changes }
}
