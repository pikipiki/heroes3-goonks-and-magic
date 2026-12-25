import type { ReactNode } from 'react'

export interface SetupHeaderProps {
  readonly eyebrow: string
  readonly title: string
  readonly selection: ReactNode
  readonly closeLabel: string
  readonly closeDisabled?: boolean
  readonly onClose: () => void
}
