import type { ReactNode } from 'react'

export type PickerKind = 'castle' | 'map'

export interface PickerDialogLabels {
  readonly title: string
  readonly close: string
  readonly back: string
}

export interface PickerDialogProps {
  readonly open: boolean
  readonly container: Element
  readonly kind?: PickerKind
  readonly labels: PickerDialogLabels
  readonly children: ReactNode
  readonly onClose: () => void
  readonly onClosed?: (() => void) | undefined
}
