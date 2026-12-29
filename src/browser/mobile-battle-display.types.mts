import type { createBattleDirector } from './battle-director.mjs'
import type { BattleDualView } from './battle-dual-view.mjs'
import type { BattlePoint, BattleState } from './battle-state.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { MobileBattleCamera } from './mobile-battle-camera.types.mjs'
import type { MobileBattleViewControl } from './mobile-battle-view.types.mjs'
import type { MobileMountState } from './mobile-mount-state.types.mjs'
import type { MobileBattleTracking } from './mobile-scene-frame.types.mjs'
import type { createDetailCamera } from './scene-camera.mjs'
import type { PanelMount } from './ui/panel-mount.mjs'

export interface MobileBattleDisplayOptions {
  readonly root: HTMLElement
  readonly rootSize: { readonly width: number; readonly height: number }
  readonly scene: HTMLCanvasElement
  readonly model: MobileMountState
  readonly viewControl: MobileBattleViewControl
  readonly teamMount: PanelMount
  readonly sendOrder: SendOrder
  readonly command: SendOrder
  readonly effectiveBattle: () => BattleState
  readonly sheetOpen: () => boolean
  readonly selectPoint: (point: BattlePoint) => void
  readonly resetGestures: () => void
  readonly renderPanel: () => void
  readonly renderControls: () => void
}

export interface MobileBattleDisplayControls {
  readonly syncBattleView: () => void
  readonly toggleBattleView: () => void
  readonly prepareBattle: () => void
}

export interface MobileBattleDisplay extends MobileBattleDisplayControls {
  readonly director: ReturnType<typeof createBattleDirector>
  readonly frameDetail: ReturnType<typeof createDetailCamera>
  readonly cameraView: MobileBattleCamera
  readonly dualBattle: BattleDualView
  readonly reducedMotion: () => boolean
  readonly followActor: () => void
  readonly updateTracking: () => MobileBattleTracking
}
