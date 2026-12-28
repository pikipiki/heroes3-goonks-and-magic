import type { ReactNode } from 'react'
import type { ResourceCost, ResourceLabels } from '../recruitment-battle.types'

export interface RecruitmentRosterProps {
  families: readonly {
    id: string | number
    name: string
    stock: ReactNode
    creatures: readonly {
      id: string | number
      name: string
      available?: boolean
      disabled?: boolean
      art?: ReactNode
      image?: string | null
      cost?: ResourceCost
    }[]
  }[]
  selected?: string | number | null
  onSelect?: (id: string | number) => void
  iconURL: (name: string) => string
  labels?: ResourceLabels
  height?: number | string
}
