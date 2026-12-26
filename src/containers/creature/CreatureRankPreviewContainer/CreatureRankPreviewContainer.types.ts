import type { StateSource } from '../../../browser/engine/state-store.types.mjs'
import type { CreatureRankView } from '../../../components/creature/CreatureRankViewTabs/CreatureRankViewTabs.types'

export interface CreatureRankControls {
  readonly rank: number
  readonly caption: string
  readonly selectedView: CreatureRankView
}

export interface CreatureRankPreviewContainerProps {
  readonly source: StateSource<CreatureRankControls>
  readonly integrated: boolean
  readonly maximumRank: number
  readonly sliderLabel: string
  readonly tabsLabel: string
  readonly detailLabel: string
  readonly radarLabel: string
  readonly onRankChange: (rank: number) => void
  readonly onSelect: (view: CreatureRankView) => void
  readonly attachView: (host: HTMLDivElement | null) => void
}
