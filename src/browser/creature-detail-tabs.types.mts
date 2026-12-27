import type { CreatureDetailTab } from '../components/creature/CreatureDetailTabs/CreatureDetailTabs.types.js'

export interface DetailSelection {
  tab: CreatureDetailTab
  rank?: number
}

export interface DetailContent {
  readonly description: string
  readonly statistics: () => string
  readonly mountStatistics: (panel: HTMLElement) => () => void
}
