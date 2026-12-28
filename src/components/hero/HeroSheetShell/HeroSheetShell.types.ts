import type { ReactNode } from 'react'
import type { StateSource } from '../../../browser/engine/state-store.types.mjs'

export type HeroSheetTab =
  'army' | 'worn' | 'backpack' | 'skills' | 'sets' | 'war-machines' | 'henchman'

export type HeroSheetNavigationAction = 'classic' | 'rebalance'

export type HeroSheetNavigationChoice =
  | {
      readonly kind: 'tab'
      readonly value: HeroSheetTab
      readonly label: string
      readonly disabled: boolean
    }
  | {
      readonly kind: 'action'
      readonly value: HeroSheetNavigationAction
      readonly label: string
      readonly disabled: boolean
      readonly hint?: string
    }

export interface HeroSheetVital {
  readonly label: string
  readonly icon: number | undefined
}

export interface HeroSheetPrimaryStat {
  readonly key: 'attack' | 'defense' | 'power' | 'knowledge'
  readonly label: string
  readonly abbreviation: string
  readonly value: number
  readonly icon: number | undefined
}

export interface HeroSheetCommander {
  readonly label: string
  readonly accessibleLabel: string
  readonly disabled: boolean
  readonly artwork:
    | { readonly kind: 'atlas'; readonly icon: number }
    | { readonly kind: 'fallback'; readonly source: string }
}

export interface HeroSheetShellState {
  readonly title: string
  readonly subtitle: string
  readonly closeLabel: string
  readonly navigationLabel: string
  readonly selectLabel: string
  readonly contentLabel: string
  readonly primaryStatsLabel: string
  readonly mana: HeroSheetVital
  readonly experience: HeroSheetVital | null
  readonly stats: readonly HeroSheetPrimaryStat[]
  readonly tab: HeroSheetTab
  readonly selectedValue: HeroSheetTab | ''
  readonly choices: readonly HeroSheetNavigationChoice[]
  readonly commander: HeroSheetCommander | null
}

export interface HeroSheetShellActions {
  readonly chooseNavigation: (value: string) => void
  readonly close: () => void
  readonly openCommander: () => void
}

export interface HeroSheetShellProps {
  readonly state: StateSource<HeroSheetShellState>
  readonly actions: HeroSheetShellActions
  readonly content: ReactNode
  readonly detail?: ReactNode
  readonly dock?: ReactNode
}
