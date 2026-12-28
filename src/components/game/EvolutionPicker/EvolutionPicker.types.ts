import type { ReactNode } from 'react'

export interface EvolutionPickerProps {
  evolutions: readonly {
    id: string | number
    name: string
    tier?: number | null
    disabled?: boolean
    art?: ReactNode
    image?: string | null
  }[]
  selected?: string | number | null
  onSelect?: (id: string | number) => void
  label?: string | null
}
