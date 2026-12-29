import type { createBattleDirector } from './battle-director.mjs'
import type { BattleState } from './battle-state.mjs'
import type { NativeBattleView } from './mobile-battle-camera.types.mjs'
import type { FittedLayout, LayoutPoint } from './mobile-layout.mjs'
import type {
  CameraPoint,
  SceneSize,
  createDetailCamera,
} from './scene-camera.mjs'
import type { SceneRegionState } from './scene-region.mjs'

export interface MobileSceneLayoutOptions {
  readonly size: SceneSize
  readonly state: BattleState & SceneRegionState
  readonly camera: CameraPoint | null
  readonly tracking: ReturnType<
    ReturnType<typeof createBattleDirector>['frame']
  >
  readonly focus: LayoutPoint | null
  readonly zoom: number
  readonly landscape: boolean
  readonly townWhole: boolean
  readonly still: boolean
  readonly dualBattle: boolean
  readonly view: NativeBattleView
  readonly frameDetail: ReturnType<typeof createDetailCamera>
}

export interface MobileSceneLayout {
  readonly layout: FittedLayout
  readonly camera: CameraPoint | null
}
