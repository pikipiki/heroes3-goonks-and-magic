import type { BattlePoint, BattleState } from './battle-state.mjs'
import type { BattleTab, PickerTarget } from './battle-target-picker.mjs'
import type { SceneActionsView } from './scene-actions.mjs'
import type { createSceneControls } from './scene-controls.mjs'

export interface MobileNavigationOptions {
  readonly root: HTMLElement
  readonly navigation: HTMLElement
  readonly rootSize: { readonly width: number; readonly height: number }
  readonly sceneControls: Pick<ReturnType<typeof createSceneControls>, 'update'>
  readonly current: () => SceneActionsView['state']
  readonly effectiveBattle: () => BattleState
  readonly selected: () => BattlePoint | null
  readonly targetPicker: () => boolean
  readonly battleTab: () => BattleTab
  readonly previewTarget: (target: PickerTarget) => void
  readonly actionView: (
    wording: SceneActionsView['wording'],
  ) => SceneActionsView
  readonly closePresentation: () => void
  readonly paintFeedback: () => void
  readonly paintHeroMovement: () => void
}
