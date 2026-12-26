import type { CreatureRankView } from '../components/creature/CreatureRankViewTabs/CreatureRankViewTabs.types.js'
import type { RankComparison } from './creature-rank-model.mjs'

export interface RankFormatter {
  readonly format: (value: number) => string
}

export interface RankPreviewOptions {
  readonly ranks: unknown
  readonly currentRank: number
  readonly language?: string
  readonly unit?: RankComparison['unit']
  readonly selection?: { rank?: number } | null
  readonly radarHost?: Element | null
}

export interface RankView extends RankComparison {
  preview: RankComparison['preview']
  view: CreatureRankView
  readonly formatter: RankFormatter
}

export interface RankPanels {
  readonly attachView: (host: HTMLDivElement | null) => void
  readonly paint: () => void
  readonly release: () => void
}
