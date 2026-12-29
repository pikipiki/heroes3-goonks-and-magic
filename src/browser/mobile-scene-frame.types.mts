import type { createBattleDirector } from './battle-director.mjs'
import type { createCanvasSizer } from './mobile-render.mjs'
import type { FittedLayout } from './mobile-layout.mjs'
import type { TouchGeometry } from './touch-geometry.mjs'

export type MobileBattleTracking = ReturnType<
  ReturnType<typeof createBattleDirector>['frame']
>

interface NativeScenePainter {
  paint(canvas: HTMLCanvasElement): unknown
}

export interface MobileSceneFrameOptions {
  readonly root: HTMLElement
  readonly scene: HTMLCanvasElement
  readonly original: HTMLCanvasElement
  readonly context: CanvasRenderingContext2D
  readonly size: ReturnType<typeof createCanvasSizer>
  readonly overlayViews: readonly { readonly active: boolean }[]
  readonly beforeBattle: readonly NativeScenePainter[]
  readonly afterBattle: readonly NativeScenePainter[]
  readonly waitsForTransition: () => boolean
  readonly getWindowToken: () => number | undefined
  readonly inBattle: () => boolean
  readonly updateBattleTracking: () => MobileBattleTracking
  readonly releaseScene: () => void
  readonly portraitTown: (width: number, height: number) => boolean
  readonly labelCenter: () => void
  readonly verticalBattle: () => boolean
  readonly portraitBattle: (tracking: MobileBattleTracking) => boolean
  readonly clearLayout: () => void
  readonly fitLayout: (
    width: number,
    height: number,
    tracking: MobileBattleTracking,
  ) => FittedLayout
  readonly paintOverview: (layout: FittedLayout) => void
  readonly setPaintedGeometry: (geometry: TouchGeometry) => void
  readonly paintBattle: (
    tracking: MobileBattleTracking,
    layout: FittedLayout,
  ) => void
}
