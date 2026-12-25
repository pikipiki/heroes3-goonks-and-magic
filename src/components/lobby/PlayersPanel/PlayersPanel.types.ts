import type { ReactNode } from 'react'

export interface PlayersPanelProps {
  readonly title: string
  readonly count: number
  readonly help: string
  readonly children: ReactNode
}
