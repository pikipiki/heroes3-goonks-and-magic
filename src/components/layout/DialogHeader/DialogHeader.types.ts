import type { ReactNode, Ref } from 'react'

export interface DialogHeaderProps {
  readonly title: ReactNode
  readonly titleId: string
  readonly titleRef?: Ref<HTMLHeadingElement>
  readonly closeLabel: string
  readonly closeDisabled?: boolean
  readonly closeAttributes?: Readonly<
    Record<`data-${string}`, string | boolean>
  >
  readonly onClose: () => void
}
