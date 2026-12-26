import type { ReactNode, RefObject } from 'react'

export interface SetupDisclosureProps {
  readonly className?: string
  readonly title: ReactNode
  readonly open: boolean
  readonly busy?: boolean
  readonly summaryRef?: RefObject<HTMLDivElement | null>
  readonly attributes?: {
    readonly [name: `data-${string}`]: string | number | boolean
  }
  readonly children: ReactNode
  readonly onToggle: (open: boolean) => void
}
