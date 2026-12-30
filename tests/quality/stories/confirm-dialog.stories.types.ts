export interface ConfirmStoryArgs {
  labels: {
    open: string
    title: string
    description: string
    cancel: string
    confirm: string
  }
  onConfirm(): void
}
