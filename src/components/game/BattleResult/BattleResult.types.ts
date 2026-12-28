import type { ReactNode } from 'react'

export interface BattleResultProps {
  won: boolean
  description?: ReactNode
  experience?: number | null
  sides: readonly {
    id: string | number
    name: string
    portrait?: string | null
    winner?: boolean
    losses: readonly {
      id: string | number
      name: string
      count: ReactNode
      art?: ReactNode
      image?: string | null
    }[]
  }[]
  score?: number | null
  onConfirm?: () => void
}
