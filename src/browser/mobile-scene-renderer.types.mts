import type { createBattleDirector } from './battle-director.mjs'
import type { createBattleDualView } from './battle-dual-view.mjs'
import type { BattlePoint } from './battle-state.mjs'
import type { MapOverview } from './map-overview.mjs'
import type { MobileBattleCamera } from './mobile-battle-camera.types.mjs'
import type { FittedLayout } from './mobile-layout.mjs'
import type { MobilePortraitBattle } from './mobile-portrait-battle.types.mjs'
import type { createCanvasSizer } from './mobile-render.mjs'
import type { MobileBattleTracking } from './mobile-scene-frame.types.mjs'
import type { MobileSceneLayoutOptions } from './mobile-scene-layout.types.mjs'
import type { createDetailCamera } from './scene-camera.mjs'
import type { MobileSceneSurfaces } from './mobile-shell-mount.types.mjs'
import type { createTownPortrait } from './town-portrait.mjs'
import type { TouchGeometry } from './touch-geometry.mjs'
import type { PanelMount } from './ui/panel-mount.mjs'

type TownPortrait = ReturnType<typeof createTownPortrait>
type DualBattle = ReturnType<typeof createBattleDualView>
type SceneState = MobileSceneLayoutOptions['state'] &
  MobilePortraitBattle['state'] &
  Parameters<TownPortrait['paint']>[3] & {
    readonly mode: string
    readonly mapOverview?: MapOverview | null
  }

export interface MobileSceneRendererOptions extends MobileSceneSurfaces {
  readonly root: HTMLElement
  readonly overviewMount: PanelMount
  readonly size: ReturnType<typeof createCanvasSizer>
  readonly frameDetail: ReturnType<typeof createDetailCamera>
  readonly director: ReturnType<typeof createBattleDirector>
  readonly cameraView: MobileBattleCamera
  readonly dualBattle: DualBattle
  readonly town: TownPortrait
  readonly current: () => SceneState
  readonly effectiveBattle: () => MobileSceneLayoutOptions['state']
  readonly camera: () => BattlePoint | null
  readonly setCamera: (point: BattlePoint | null) => void
  readonly focus: () => BattlePoint | null
  readonly zoom: () => number
  readonly landscape: () => boolean
  readonly still: () => boolean
  readonly townWhole: () => boolean
  readonly townPortraitEnabled: () => boolean
  readonly selected: () => BattlePoint | null
  readonly isMoving: () => boolean
  readonly syncBattleView: () => void
}

export interface MobileSceneRenderer {
  readonly fitLayout: (
    width: number,
    height: number,
    tracking: MobileBattleTracking,
  ) => FittedLayout
  readonly getLayout: () => FittedLayout | null
  readonly clearLayout: () => void
  readonly reset: () => void
  readonly isPainted: () => boolean
  readonly getPaintedGeometry: () => TouchGeometry | null
  readonly setPaintedGeometry: (geometry: TouchGeometry) => void
  readonly paintPortrait: (tracking?: MobileBattleTracking) => boolean
  readonly paintPortraitFrame: (tracking: MobileBattleTracking) => boolean
  readonly paintTown: (width: number, height: number) => boolean
  readonly paintOverview: (layout: FittedLayout) => void
  readonly paintBattle: (
    tracking: MobileBattleTracking,
    layout: FittedLayout,
  ) => void
  readonly release: () => void
}

export type MobileSceneProjection = Pick<
  MobileSceneRenderer,
  | 'fitLayout'
  | 'getLayout'
  | 'clearLayout'
  | 'reset'
  | 'isPainted'
  | 'getPaintedGeometry'
  | 'setPaintedGeometry'
  | 'paintPortrait'
>
