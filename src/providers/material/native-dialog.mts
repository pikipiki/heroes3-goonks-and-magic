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
  const originalAttributes: DialogOwner['originalAttributes'] = new Map()
  const appliedAttributes: DialogOwner['appliedAttributes'] = new Map()
  const addedClasses: DialogOwner['addedClasses'] = new Set()
  const originalStyles: DialogOwner['originalStyles'] = new Map(
    ADOPTED_DIALOG_STYLES.map((name) => [
      name,
      [
        nativeRoot.style.getPropertyValue(name),
        nativeRoot.style.getPropertyPriority(name),
      ],
    ]),
  )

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
    originalAttributes,
    appliedAttributes,
    addedClasses,
    originalStyles,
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
  const canRestoreBeforeAnchor =
    anchor?.parentNode &&
    nativeRoot.parentNode &&
    nativeRoot.parentNode !== anchor.parentNode

  if (canRestoreBeforeAnchor) {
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

  function attachModal(node: HTMLElement | null): void {
    owner.modalRoot = node
  }

  function forwardClose(
    event: unknown,
    reason: Parameters<NonNullable<DialogProps['onClose']>>[1],
  ): void {
    options.onClose?.(event, reason)
  }

  const labelledBy =
    options.ariaLabelledby ||
    nativeRoot.getAttribute('aria-labelledby') ||
    undefined
  const describedBy =
    options.ariaDescribedby ||
    nativeRoot.getAttribute('aria-describedby') ||
    undefined
  const accessibleName =
    options.ariaLabel || nativeRoot.getAttribute('aria-label') || undefined

  flushSync(() =>
    react.render(
      themed(
        nativeElement(Dialog, {
          open,
          container: resolveContainer(owner),
          maxWidth: false,
          disableScrollLock: true,
          closeAfterTransition: false,
          'aria-labelledby': labelledBy,
          'aria-describedby': describedBy,
          'aria-label': accessibleName,
          onClose: forwardClose,
          transitionDuration: options.transitionDuration,
          slots,
          slotProps: {
            root: {
              ref: attachModal,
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
  const shouldReplaceAnchor =
    !anchor?.isConnected ||
    (nativeRoot.parentNode !== paperHost &&
      nativeRoot.parentNode !== anchor.parentNode)

  if (shouldReplaceAnchor) {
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
    if (owner.disposed) {
      return
    }

    const next = Boolean(value)
    if (next === owner.open) {
      return
    }

    if (next) {
      prepareNativeHost(owner)
    }

    owner.open = next
    if (!next) {
      restoreNativeNode(owner)
    }

    renderDialog(owner, slots)
  }

  function update(next: RuntimeDialogOptions = {}): void {
    owner.options = { ...owner.options, ...next }
    renderDialog(owner, slots)
  }

  function dispose(): void {
    if (owner.disposed) {
      return
    }

    owner.disposed = true
    owner.open = false
    restoreNativeNode(owner)
    const currentRoot = owner.react
    if (currentRoot) {
      flushSync(() => currentRoot.unmount())
    }

    restoreNativeNode(owner, true)
    owner.host?.remove()
    owner.anchor?.remove()
    owner.react = null
    owner.host = null
  }

  function readAnchor(): Comment | null {
    return owner.anchor
  }

  function readDialogRoot(): HTMLElement | null {
    return owner.modalRoot
  }

  function isOpen(): boolean {
    return owner.open
  }

  const boundary: RuntimeDialogBoundary = {
    anchor: null,
    dialogRoot: null,
    open: false,
    setOpen,
    update,
    dispose,
  }
  Object.defineProperties(boundary, {
    anchor: { get: readAnchor, enumerable: true, configurable: true },
    dialogRoot: { get: readDialogRoot, enumerable: true, configurable: true },
    open: { get: isOpen, enumerable: true, configurable: true },
  })

  return boundary
}
