import type { ReactNode, RefObject } from 'react'

export interface SetupDisclosureProps {
  readonly className: string
  readonly title: ReactNode
  readonly open: boolean
  readonly summaryRef?: RefObject<HTMLDivElement | null>
  readonly children: ReactNode
  readonly onToggle: (open: boolean) => void
}
