export interface NativeDialogBoundary {
  readonly setOpen: (open: boolean) => void
}

export interface NativeDialogShim {
  readonly dispose: () => void
}

interface DialogRecord {
  boundary: NativeDialogBoundary
  readonly api: NativeDialogShim
}

const dialogs = new WeakMap<Element, DialogRecord>()

const isDialog = (element: Element): element is HTMLDialogElement =>
  element.tagName === 'DIALOG'

function replaceMethods(
  dialog: HTMLDialogElement,
  methods: Readonly<Record<string, (value?: unknown) => void>>,
) {
  const previous = Object.keys(methods).map((name) => ({
    name,
    descriptor: Object.getOwnPropertyDescriptor(dialog, name),
  }))
  for (const [name, value] of Object.entries(methods))
    Object.defineProperty(dialog, name, {
      configurable: true,
      writable: true,
      value,
    })

  return () => {
    for (const { name, descriptor } of previous)
      if (descriptor) Object.defineProperty(dialog, name, descriptor)
      else Reflect.deleteProperty(dialog, name)
  }
}

function mountDialog(
  dialog: HTMLDialogElement,
  boundary: NativeDialogBoundary,
) {
  const show = () => {
    if (!dialog.isConnected)
      throw new DOMException(
        'The dialog is not connected to a document.',
        'InvalidStateError',
      )

    dialog.setAttribute('open', '')
    record.boundary.setOpen(true)
  }

  const close = (value?: unknown) => {
    if (!dialog.open) return

    if (value !== undefined) dialog.returnValue = String(value)

    dialog.removeAttribute('open')
    record.boundary.setOpen(false)
    queueMicrotask(() => dialog.dispatchEvent(new Event('close')))
  }

  const restoreMethods = replaceMethods(dialog, {
    show,
    showModal: show,
    close,
  })
  const record: DialogRecord = {
    boundary,
    api: {
      dispose() {
        if (dialogs.get(dialog) !== record) return

        restoreMethods()
        dialogs.delete(dialog)
      },
    },
  }
  dialogs.set(dialog, record)

  return record.api
}

export function installNativeDialog(
  root: Element,
  boundary: NativeDialogBoundary,
): NativeDialogShim | null {
  if (!isDialog(root)) return null

  const existing = dialogs.get(root)
  if (!existing) return mountDialog(root, boundary)

  existing.boundary = boundary

  return existing.api
}
