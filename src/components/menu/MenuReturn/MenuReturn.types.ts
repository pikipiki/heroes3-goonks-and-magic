import type { Ref } from 'react'

export interface MenuReturnProps {
  readonly label: string
  readonly barRef?: Ref<HTMLElement>
  readonly onReturn: () => void
}
