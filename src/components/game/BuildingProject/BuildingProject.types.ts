import type { ReactNode } from 'react'
import type { ResourceCost, ResourceLabels } from '../recruitment-battle.types'

export interface BuildingProjectProps {
  building: {
    id: string | number
    name: string
    subtitle?: ReactNode
    image?: string | null
    description?: ReactNode
    cost?: ResourceCost
    prerequisites?: readonly {
      id?: string | number | null
      name: string
      met?: boolean
    }[]
    reason?: ReactNode
    canBuild?: boolean
  }
  iconURL: (name: string) => string
  labels?: ResourceLabels
  onBuild?: (id: string | number) => void
  onSelect?: (id: string | number) => void
  selected?: boolean
}
