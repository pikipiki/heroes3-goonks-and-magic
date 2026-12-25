import type { ReactNode } from 'react'

export interface RailHeaderProps {
  readonly className?: string
  readonly title: string
  readonly titleId: string
  readonly picture?: ReactNode
  readonly action?: ReactNode
  readonly closeLabel: string
  readonly closeDisabled?: boolean
  readonly closeFilled?: boolean
  readonly children?: ReactNode
  readonly onClose: () => void
}
