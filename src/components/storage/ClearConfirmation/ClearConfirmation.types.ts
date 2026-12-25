export interface ClearConfirmationProps {
  readonly question: string
  readonly promise: string
  readonly confirmLabel: string
  readonly cancelLabel: string
  readonly disabled: boolean
  readonly onConfirm: () => void
  readonly onCancel: () => void
}
