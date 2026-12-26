import type { ReactNode } from 'react'

export interface CommanderMasteryRowProps {
  readonly skillId: number
  readonly name: string
  readonly icon: ReactNode
  readonly rank: ReactNode
  readonly action: ReactNode
}
