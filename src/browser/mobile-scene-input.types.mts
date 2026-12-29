import type { SceneGesturesOptions } from './scene-gestures.mjs'

export type MobileSceneInput = Omit<
  SceneGesturesOptions,
  'acceptsTouch' | 'canPinch' | 'canDrag'
> & {
  readonly verticalActive: () => boolean
  readonly paintPortrait: () => boolean
  readonly inBattle: () => boolean
  readonly blocksBattleTouch: () => boolean | undefined
}
