import type { BattlePanel, BattlePanelView } from './battle-panel.mjs'
import type { BattlePoint, BattleState } from './battle-state.mjs'
import type { BattleTab } from './battle-target-picker.mjs'
import type { MobileArtwork } from './mobile-artwork.types.mjs'
import type { MobileEngineState } from './mobile-engine-events.types.mjs'
import type { MobilePointer } from './mobile-pointer.types.mjs'
import type { PanelMount } from './ui/panel-mount.mjs'

export interface MobileCombatPanelOptions {
  readonly root: HTMLElement
  readonly navigation: HTMLElement
  readonly panel: HTMLElement
  readonly selection: HTMLElement
  readonly panelMount: PanelMount
  readonly panelView: BattlePanel
  readonly landscape: () => boolean
  readonly current: () => MobileEngineState
  readonly effective: () => BattleState
  readonly selected: () => BattlePoint | null
  readonly select: (point: BattlePoint | null) => void
  readonly focus: (point: BattlePoint) => void
  readonly moving: () => boolean
  readonly clearMovement: () => void
  readonly pointer: MobilePointer['send']
  readonly pendingAuto: () => BattlePanelView['pendingAuto']
  readonly pendingSpell: () => BattlePanelView['pendingSpell']
  readonly refreshControls: () => void
}

export interface MobileCombatPanel {
  readonly render: () => void
  readonly syncSelection: () => void
  readonly active: () => boolean
  readonly targetTab: () => BattleTab
  readonly previewTarget: (target: BattlePoint) => void
  readonly show: (side: BattleTab) => void
  readonly close: () => void
  readonly clearPicker: () => void
  readonly bind: () => void
  readonly getChoice: () => string | undefined
}

export interface MobileBattleInspectionOptions {
  readonly body: HTMLElement
  readonly current: () => BattleState
  readonly portraitSource: MobileArtwork['portraitSource']
  readonly openSheet: (kind: string, title: string) => void
}
