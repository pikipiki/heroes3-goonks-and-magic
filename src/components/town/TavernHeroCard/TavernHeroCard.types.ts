import type { TavernGuest } from '../../../utils/tavernView.types'

export interface TavernHeroCardProps {
  readonly guest: TavernGuest
  readonly canRecruit: boolean
  readonly equipmentLabel: string
  readonly equipmentOfLabel: string
  readonly recruitLabel: string
  readonly onInspect: () => void
  readonly onRecruit: () => void
}
