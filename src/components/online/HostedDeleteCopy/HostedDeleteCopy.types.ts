import type { ReactNode } from 'react'

export interface HostedDeleteCopyProps {
  readonly title: string
  readonly gameName?: string
  readonly actions?: ReactNode
  readonly explanation: string
}
