import type { ReactNode } from 'react'

export interface GameDialogProps {
  readonly open: boolean
  readonly container: Element
  readonly labelledBy: string
  readonly surface?: Readonly<Record<string, string>>
  readonly fitted?: boolean
  readonly isolated?: boolean
  readonly children: ReactNode
  readonly onClose: () => void
  readonly onClosed?: (() => void) | undefined
}
