import type { KingdomProfile } from '../../../utils/thievesGuildView.types'

export interface KingdomProfileCardsProps {
  readonly profile: KingdomProfile
  readonly heroTitle: string
  readonly creatureTitle: string
  readonly personalityLabel: string
  readonly skillsLabel: string
}
