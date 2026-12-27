import type { ReactNode } from 'react'

export interface BattleInspectionEntry {
  stackId: number
  name: string
  summary: string
  portrait: ReactNode
}

export interface BattleInspectionGroup {
  title: string
  entries: readonly BattleInspectionEntry[]
}

export interface BattleInspectionSheetProps {
  helpText: string
  inspectLabel: string
  canInspect: boolean
  groups: readonly BattleInspectionGroup[]
}
