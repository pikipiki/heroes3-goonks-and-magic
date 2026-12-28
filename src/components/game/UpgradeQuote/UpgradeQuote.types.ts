import type { ReactNode } from 'react'
import type { ResourceCost, ResourceLabels } from '../recruitment-battle.types'

export interface UpgradeQuoteProps {
  rows: readonly {
    id: string | number
    count: ReactNode
    from: ReactNode
    to: ReactNode
    cost?: ResourceCost
    reason?: ReactNode
  }[]
  totalCost?: ResourceCost
  iconURL: (name: string) => string
  labels?: ResourceLabels
  onConfirm?: () => void
  canUpgrade?: boolean
  reason?: ReactNode
}
