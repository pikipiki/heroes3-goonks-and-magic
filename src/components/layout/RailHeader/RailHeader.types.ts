import type { ReactNode } from 'react'

export interface RailHeaderProps {
  readonly title: string
  readonly titleId: string
  readonly picture?: ReactNode
  readonly closeLabel: string
  readonly onClose: () => void
}
