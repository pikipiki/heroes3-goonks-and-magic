import type { BattlePoint } from './battle-state.mjs'
import type { MobileBattleDisplay } from './mobile-battle-display.types.mjs'
import type {
  MobileEngineControls,
  MobileNativeInput,
} from './mobile-engine-controls.types.mjs'
import type { MountedMobileScenery } from './mobile-mount-parts.types.mjs'
import type { MobileMountState } from './mobile-mount-state.types.mjs'
import type { MobileSceneFrameOptions } from './mobile-scene-frame.types.mjs'
import type { MobileSceneRenderer } from './mobile-scene-renderer.types.mjs'
import type { MobileShellMount } from './mobile-shell-mount.types.mjs'
import type { SceneGestures } from './scene-gestures.mjs'

type SceneLayers = Pick<
  MobileSceneFrameOptions,
  'overlayViews' | 'beforeBattle' | 'afterBattle' | 'waitsForTransition'
>

export interface MobilePlayfieldOptions {
  readonly shell: MobileShellMount
  readonly scenery: MountedMobileScenery
  readonly model: MobileMountState
  readonly renderer: MobileSceneRenderer
  readonly battleDisplay: MobileBattleDisplay
  readonly engine: Pick<
    MobileEngineControls,
    'command' | 'heroMove' | 'newBuilding'
  >
  readonly input: Pick<
    MobileNativeInput,
    'touches' | 'mapPan' | 'mobilePointer'
  >
  readonly layers: SceneLayers
  readonly resetGestures: () => void
  readonly syncBattleSelection: () => void
  readonly renderControls: () => void
  readonly selectBattlePoint: (point: BattlePoint) => void
}

export type MobilePlayfield = Pick<SceneGestures, 'release'>
