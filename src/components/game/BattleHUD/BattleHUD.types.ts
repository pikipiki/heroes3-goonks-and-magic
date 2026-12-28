import type { ReactNode } from 'react'

export interface BattleHUDProps {
  active: {
    name: string
    count: ReactNode
    health: ReactNode
    image?: string | null
  }
  stats?: readonly { label: string; value: ReactNode }[]
  effects?: readonly { id: string | number; name: string }[]
  initiative?: readonly {
    id: string | number
    name: string
    active?: boolean
  }[]
  actions: readonly {
    id: string | number
    label: ReactNode
    enabled?: boolean
    primary?: boolean
  }[]
  onAction?: (id: string | number) => void
  onInspect?: () => void
}
