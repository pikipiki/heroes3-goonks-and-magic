import type { ReactNode } from 'react'
import type { SetupHeroHero } from '../setup-hero.types'
import type { ResourceCost, ResourceLabels } from '../recruitment-battle.types'

export interface HeroHireCardProps {
  hero: SetupHeroHero & { id?: string | number | null; name?: string }
  cost?: ResourceCost
  iconURL: (name: string) => string
  labels?: ResourceLabels
  previews?: Record<string, ReactNode>
  onInspect?: (tab: string) => void
  onRecruit?: (id: string | number | null | undefined) => void
  canRecruit?: boolean
  reason?: ReactNode
}
