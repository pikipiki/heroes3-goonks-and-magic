export type CreatureRankView = 'detail' | 'radar'

export interface CreatureRankViewTabsProps {
  readonly integrated: boolean
  readonly selectedView: CreatureRankView
  readonly label: string
  readonly detailLabel: string
  readonly radarLabel: string
  readonly onSelect: (view: CreatureRankView) => void
}
