import type { ReactNode } from 'react'

export interface CreatureDetailsProps {
  creature: { image?: string | null; name: string; description?: string | null }
  art?: ReactNode
  stats?: readonly { label: string; value: ReactNode }[]
  abilities?: readonly {
    id?: string | number | null
    name: string
    description?: string | null
  }[]
  count?: number | null
}
