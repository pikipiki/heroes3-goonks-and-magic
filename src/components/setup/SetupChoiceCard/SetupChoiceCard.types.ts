import type { ReactNode, RefObject } from 'react'

export interface SetupChoiceCardProps {
  readonly title: string
  readonly summary: string
  readonly choice: ReactNode
  readonly hint: string
  readonly picture: string
  readonly busyMessage?: string | null
  readonly disabled?: boolean
  readonly cardRef?: RefObject<HTMLElement | null>
  readonly onOpen: () => void
}
