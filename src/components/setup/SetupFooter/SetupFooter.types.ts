import type { ReactNode } from 'react'

export interface SetupFooterProps {
  readonly status: ReactNode
  readonly startLabel: string
  readonly startDisabled?: boolean
  readonly onStart: () => void
  readonly children?: ReactNode
}
