import type { BatchActionView } from '../../../utils/recruitmentBatchView.types'

export interface BatchActionsProps {
  readonly primary: BatchActionView
  readonly cancelLabel: string | null
  readonly onPrimary: () => void
  readonly onCancel: () => void
}
