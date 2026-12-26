import type { StateSource } from '../../../browser/engine/state-store.types.mjs'

export interface HeroArmyDockLabels {
  readonly equipment: string
  readonly equipmentTitle: string
  readonly manage: string
  readonly details: string
  readonly detailsTitle: string
  readonly more: string
  readonly moreAccessible: string
  readonly split: string
  readonly quantity: string
  readonly decrease: string
  readonly increase: string
}

export interface HeroArmySplitState {
  readonly amount: number
  readonly maximum: number
  readonly revision: number
}

export interface HeroArmyDockState {
  readonly visible: boolean
  readonly showEquipment: boolean
  readonly showManage: boolean
  readonly canManage: boolean
  readonly canInspect: boolean
  readonly canSplit: boolean
  readonly split: HeroArmySplitState | null
  readonly labels: HeroArmyDockLabels
}

export interface HeroArmyDockActions {
  readonly onEquipment: (trigger: HTMLElement) => void
  readonly onManage: () => void
  readonly onInspect: () => void
  readonly onToggleSplit: (checked: boolean) => void
  readonly onTypeSplit: (text: string) => void
  readonly onStepSplit: (delta: number) => void
}

export interface HeroArmyDockProps {
  readonly state: HeroArmyDockState
  readonly actions: HeroArmyDockActions
}

export interface HeroArmyDockSourceProps {
  readonly state: StateSource<HeroArmyDockState>
  readonly actions: HeroArmyDockActions
}

export interface HeroArmySplitEditorProps {
  readonly split: HeroArmySplitState
  readonly labels: HeroArmyDockLabels
  readonly onTypeSplit: HeroArmyDockActions['onTypeSplit']
  readonly onStepSplit: HeroArmyDockActions['onStepSplit']
}

export interface HeroArmyQuantityDraft {
  readonly value: string
  readonly revision: number
}

export interface HeroArmyDockMenuState {
  readonly anchor: HTMLButtonElement | null
  readonly open: boolean
}

export interface HeroArmyDockChoicesProps extends HeroArmyDockProps {
  readonly opener: HTMLButtonElement
  readonly open: boolean
  readonly menuId: string
  readonly triggerId: string
  readonly onDismiss: (opener: HTMLButtonElement) => void
}
