import type { ReactNode } from 'react'

export interface TroopEquippedObjectProps {
  readonly name: string
  readonly description: string
  readonly removeLabel: string
  readonly artwork: ReactNode
  readonly removeDisabled: boolean
  readonly onRemove?: () => void
}
