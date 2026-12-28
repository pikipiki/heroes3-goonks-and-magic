import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import Dialog from '@mui/material/Dialog'

import { themed } from './themed.mts'
import { nativeElement } from './native-element.mjs'
import { createDialogSlots } from './native-dialog-slots.mjs'

import type { DialogProps } from '@mui/material/Dialog'
import type {
  DialogOwner,
  DialogSlots,
  RuntimeDialogOptions,
  RuntimeDialogBoundary,
} from './runtime.types.mjs'

const ADOPTED_DIALOG_STYLES = ['opacity', 'visibility', 'transition']

function createOwner(
  nativeRoot: HTMLElement,
  options: RuntimeDialogOptions,
): DialogOwner {
  return {
    nativeRoot,
    options: { ...options },
    react: null,
    host: null,
    anchor: null,
    open: false,
    disposed: false,
    paperHost: null,
    modalRoot: null,
    originalAttributes: new Map(),
    appliedAttributes: new Map(),
    addedClasses: new Set(),
    originalStyles: new Map(
      ADOPTED_DIALOG_STYLES.map((name) => [
        name,
        [
          nativeRoot.style.getPropertyValue(name),
          nativeRoot.style.getPropertyPriority(name),
        ],
      ]),
    ),
  }
}

function resolveContainer(owner: DialogOwner): Element {
  const { nativeRoot, anchor, options } = owner
  const origin = anchor?.parentElement
  return (
    options.container ||
    (origin?.matches('.mobile-play,#mobile-app')
      ? origin
      : nativeRoot.closest('#mobile-app')) ||
    origin ||
    nativeRoot.ownerDocument.body
  )
}

function restoreNativeNode(owner: DialogOwner, finish = false): void {
  const {
    nativeRoot,
    anchor,
    originalAttributes,
    appliedAttributes,
    addedClasses,
    originalStyles,
  } = owner
  if (
    anchor?.parentNode &&
    nativeRoot.parentNode &&
    nativeRoot.parentNode !== anchor.parentNode
  ) {
    anchor.parentNode.insertBefore(nativeRoot, anchor.nextSibling)
  }

  if (!finish) {
    return
  }

  for (const name of addedClasses) {
    nativeRoot.classList.remove(name)
  }

  addedClasses.clear()
  for (const [name, value] of originalAttributes) {
    if (nativeRoot.getAttribute(name) !== appliedAttributes.get(name)) {
      continue
    }

    if (value === null) {
      nativeRoot.removeAttribute(name)
    } else {
      nativeRoot.setAttribute(name, value)
    }
  }

  originalAttributes.clear()
  appliedAttributes.clear()
  for (const [name, [value, priority]] of originalStyles) {
    if (value) {
      nativeRoot.style.setProperty(name, value, priority)
    } else {
      nativeRoot.style.removeProperty(name)
    }
  }
}

function renderDialog(owner: DialogOwner, slots: DialogSlots): void {
  const { react, open, options, nativeRoot } = owner
  if (!react) {
    return
  }

  const pointerEvents = open ? 'auto' : 'none'
  const overlayStyle = { position: 'absolute', pointerEvents }
  flushSync(() =>
    react.render(
      themed(
        nativeElement(Dialog, {
          open,
          container: resolveContainer(owner),
          maxWidth: false,
          disableScrollLock: true,
          closeAfterTransition: false,
          'aria-labelledby':
            options.ariaLabelledby ||
            nativeRoot.getAttribute('aria-labelledby') ||
            undefined,
          'aria-describedby':
            options.ariaDescribedby ||
            nativeRoot.getAttribute('aria-describedby') ||
            undefined,
          'aria-label':
            options.ariaLabel ||
            nativeRoot.getAttribute('aria-label') ||
            undefined,
          onClose: (
            event: unknown,
            reason: Parameters<NonNullable<DialogProps['onClose']>>[1],
          ) => options.onClose?.(event, reason),
          transitionDuration: options.transitionDuration,
          slots,
          slotProps: {
            root: {
              ref: (node: HTMLElement | null) => {
                owner.modalRoot = node
              },
              style: overlayStyle,
            },
            paper: { 'aria-label': options.ariaLabel },
            backdrop: { style: overlayStyle },
          },
        }),
      ),
    ),
  )
}

function prepareNativeHost(owner: DialogOwner): void {
  const { nativeRoot, anchor, paperHost } = owner
  if (
    !anchor?.isConnected ||
    (nativeRoot.parentNode !== paperHost &&
      nativeRoot.parentNode !== anchor.parentNode)
  ) {
    anchor?.remove()
    const newAnchor =
      nativeRoot.ownerDocument.createComment('mui-dialog-anchor')
    owner.anchor = newAnchor
    nativeRoot.before(newAnchor)
  }

  if (!owner.react) {
    const host = nativeRoot.ownerDocument.createElement('div')
    owner.host = host
    host.dataset.uiDialogBoundary = ''
    host.style.display = 'contents'
    resolveContainer(owner).append(host)
    owner.react = createRoot(host)
  }
}

export function createMaterialDialogBoundary(
  nativeRoot: HTMLElement,
  initialOptions: RuntimeDialogOptions = {},
): RuntimeDialogBoundary {
  const owner = createOwner(nativeRoot, initialOptions)
  const slots = createDialogSlots(owner, (finish) =>
    restoreNativeNode(owner, finish),
  )

  function setOpen(value: boolean): void {
    if (owner.disposed) return
    const next = Boolean(value)
    if (next === owner.open) return
    if (next) prepareNativeHost(owner)
    owner.open = next
    if (!next) restoreNativeNode(owner)
    renderDialog(owner, slots)
  }

  function update(next: RuntimeDialogOptions = {}): void {
    owner.options = { ...owner.options, ...next }
    renderDialog(owner, slots)
  }

  function dispose(): void {
    if (owner.disposed) return
    owner.disposed = true
    owner.open = false
    restoreNativeNode(owner)
    const currentRoot = owner.react
    if (currentRoot) flushSync(() => currentRoot.unmount())
    restoreNativeNode(owner, true)
    owner.host?.remove()
    owner.anchor?.remove()
    owner.react = null
    owner.host = null
  }

  return {
    get anchor() {
      return owner.anchor
    },
    get dialogRoot() {
      return owner.modalRoot
    },
    get open() {
      return owner.open
    },
    setOpen,
    update,
    dispose,
  }
}
