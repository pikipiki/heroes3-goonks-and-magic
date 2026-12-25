export interface PromptDialogProps {
  readonly open: boolean
  readonly container: Element
  readonly title: string
  readonly message: string
  readonly confirmLabel: string
  readonly cancelLabel?: string
  readonly onConfirm: () => void
  readonly onCancel: () => void
}
