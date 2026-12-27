export type CreatureDetailTab = 'description' | 'statistics'

export interface CreatureDetailTabsProps {
  readonly selected: CreatureDetailTab
  readonly label: string
  readonly descriptionLabel: string
  readonly statisticsLabel: string
  readonly onSelect: (tab: CreatureDetailTab) => void
}
