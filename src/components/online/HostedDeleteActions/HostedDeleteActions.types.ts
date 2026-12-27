export interface HostedDeleteActionsProps {
  readonly cancelLabel: string
  readonly confirmLabel: string
  readonly busy: boolean
  readonly onCancel?: () => void
  readonly onConfirm?: () => void
}
