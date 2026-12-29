import type { MobileEngineState } from './mobile-engine-events.types.mjs'
import type { createNewBuilding } from './new-building.mjs'
import type { createSceneLabels } from './scene-labels.mjs'
import type { createConstructionWait } from './screen-orders.mjs'
import type { PanelMount } from './ui/panel-mount.mjs'

type NativePanel = { readonly update: (state: MobileEngineState) => unknown }

export interface MobileViewUpdateOptions {
  readonly current: () => MobileEngineState
  readonly beforeInspection: readonly NativePanel[]
  readonly afterInspection: readonly NativePanel[]
  readonly currentSheet: () => string
  readonly showInspection: (refresh: boolean) => void
  readonly shouldRestoreArmy: () => boolean
  readonly restoreArmy: () => void
}

export interface MobileFinishUpdateOptions {
  readonly root: HTMLElement
  readonly sceneHint: HTMLElement
  readonly overviewMount: PanelMount
  readonly townZoomMount: PanelMount
  readonly sceneLabels: ReturnType<typeof createSceneLabels>
  readonly current: () => MobileEngineState
  readonly updateRecruitAmount: () => void
  readonly syncBattleView: () => void
  readonly renderBattlePanel: () => void
  readonly landscape: () => boolean
  readonly townPortraitEnabled: () => boolean
  readonly townWhole: () => boolean
  readonly refreshRecruitmentBatch: () => void
  readonly refreshControls: () => void
  readonly currentSheet: () => string
  readonly followArmy: (changedTurn: boolean) => void
  readonly updateTownBuildings: () => void
  readonly updateWeeklyRecruits: () => void
  readonly newBuilding: ReturnType<typeof createNewBuilding>
  readonly construction: ReturnType<typeof createConstructionWait>
  readonly showConstructedTown: () => void
  readonly closeSheet: () => void
  readonly openBuildingMenu: () => void
  readonly notify: (message: string) => void
}
