import type { Ref } from 'react'

export interface DialogHeaderProps {
  readonly title: string
  readonly titleId: string
  readonly titleRef?: Ref<HTMLHeadingElement>
  readonly closeLabel: string
  readonly closeDisabled?: boolean
  readonly closeAttributes?: Readonly<Record<`data-${string}`, string>>
  readonly onClose: () => void
}
