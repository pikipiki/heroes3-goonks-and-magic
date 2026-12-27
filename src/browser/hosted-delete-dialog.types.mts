export interface DeleteDialog {
  readonly dialog: HTMLDialogElement
  readonly name: HTMLElement
  readonly cancel: HTMLButtonElement
  readonly confirm: HTMLButtonElement
  readonly setBusy: (busy: boolean) => void
}
