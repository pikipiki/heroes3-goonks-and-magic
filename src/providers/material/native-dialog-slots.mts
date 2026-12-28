import { forwardRef, useLayoutEffect } from 'react'
import { setRef } from '@mui/material/utils'

import { nativeElement } from './native-element.mjs'

import type { CSSProperties } from 'react'
import type {
  DialogOwner,
  DialogSlots,
  NativeContainerProps,
  NativePaperProps,
} from './runtime.types.mjs'

function adoptNativePaper(owner: DialogOwner): void {
  const { open, paperHost, nativeRoot } = owner
  const shouldAdoptPaper =
    open && paperHost && nativeRoot.parentNode !== paperHost

  if (shouldAdoptPaper) {
    paperHost.append(nativeRoot)
  }
}

function applyPaperAttribute(
  owner: DialogOwner,
  name: string,
  value: unknown,
): void {
  if (value === undefined || value === null) {
    return
  }

  const { nativeRoot, originalAttributes, appliedAttributes } = owner
  if (!originalAttributes.has(name)) {
    originalAttributes.set(name, nativeRoot.getAttribute(name))
  }

  const text = String(value)
  appliedAttributes.set(name, text)
  if (nativeRoot.getAttribute(name) !== text) {
    nativeRoot.setAttribute(name, text)
  }
}

function applyPaperClasses(owner: DialogOwner, className: string): void {
  const classes = className.split(/\s+/).filter((name) => name !== '')
  for (const name of classes) {
    if (!owner.nativeRoot.classList.contains(name)) {
      owner.nativeRoot.classList.add(name)
      owner.addedClasses.add(name)
    }
  }
}

export function findModalAncestor(
  target: EventTarget | null,
): Element | undefined | null {
  return target instanceof Element
    ? target.closest('.MuiModal-root')
    : undefined
}

export function getContainerTransition(
  style: CSSProperties = {},
): readonly (readonly [string, string])[] {
  const { opacity, visibility } = style

  const animatedProperties: readonly (readonly [string, string])[] =
    Object.entries({ opacity, visibility }).flatMap(([name, value]) =>
      value === undefined ? [] : [[name, String(value)]],
    )

  return animatedProperties
}

function forwardEscape(owner: DialogOwner, event: KeyboardEvent): void {
  const { modalRoot } = owner
  if (event.key !== 'Escape' || !modalRoot) {
    return
  }

  const owningModal = findModalAncestor(event.target)
  if (owningModal && owningModal !== modalRoot) {
    return
  }

  event.stopPropagation()
  event.preventDefault()
  modalRoot.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: event.key,
      code: event.code,
      bubbles: true,
      cancelable: true,
      shiftKey: event.shiftKey,
      ctrlKey: event.ctrlKey,
      altKey: event.altKey,
      metaKey: event.metaKey,
    }),
  )
}

function createPaper(
  owner: DialogOwner,
  restore: (finish?: boolean) => void,
): DialogSlots['paper'] {
  return forwardRef<HTMLElement, NativePaperProps>(
    function NativeDialogPaper(props, elementRef) {
      const {
        children,
        ownerState,
        as: paperComponent,
        elevation,
        className,
        role,
        tabIndex,
        ...other
      } = props
      useLayoutEffect(() => {
        adoptNativePaper(owner)

        return () => restore(true)
      }, [])
      useLayoutEffect(() => {
        adoptNativePaper(owner)
        applyPaperAttribute(owner, 'aria-hidden', 'false')
        applyPaperClasses(owner, className)
        applyPaperAttribute(owner, 'role', role)
        applyPaperAttribute(owner, 'tabindex', tabIndex)
        for (const [name, value] of Object.entries(other)) {
          if (name.startsWith('aria-') || name.startsWith('data-')) {
            applyPaperAttribute(owner, name, value)
          }
        }
      })

      function attachPaper(node: HTMLDivElement | null): void {
        owner.paperHost = node
        setRef(elementRef, node ? owner.nativeRoot : null)
      }

      return nativeElement('div', {
        'data-ui-dialog-paper-host': true,
        style: { display: 'contents' },
        ref: attachPaper,
      })
    },
  )
}

function createContainer(owner: DialogOwner): DialogSlots['container'] {
  const { nativeRoot } = owner

  return forwardRef<HTMLElement, NativeContainerProps>(
    function NativeDialogContainer(props, elementRef) {
      const { children, ownerState, style, onFocus, tabIndex, ...other } = props
      useLayoutEffect(() => {
        for (const [name, value] of getContainerTransition(style)) {
          nativeRoot.style.setProperty(name, value)
        }
      })
      useLayoutEffect(() => {
        if (!onFocus) {
          return
        }

        nativeRoot.addEventListener('focusin', onFocus)

        return () => nativeRoot.removeEventListener('focusin', onFocus)
      }, [onFocus])
      useLayoutEffect(() => {
        function escape(event: KeyboardEvent): void {
          forwardEscape(owner, event)
        }

        nativeRoot.addEventListener('keydown', escape, true)

        return () => nativeRoot.removeEventListener('keydown', escape, true)
      }, [])

      function attachContainer(node: HTMLElement | null): void {
        setRef(elementRef, node ? nativeRoot : null)
      }

      return nativeElement(
        'div',
        {
          ...other,
          style: { display: 'contents' },
          ref: attachContainer,
        },
        children,
      )
    },
  )
}

export function createDialogSlots(
  owner: DialogOwner,
  restore: (finish?: boolean) => void,
): DialogSlots {
  const paper = createPaper(owner, restore)
  const container = createContainer(owner)

  return { paper, container }
}
