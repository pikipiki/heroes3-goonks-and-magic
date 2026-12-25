import { createUIElement } from './material-components.mjs'

export interface NativeViewportOptions {
  readonly className?: string
}

export interface NativeViewport {
  readonly element: HTMLElement | undefined
  mount(parent: Element | null | undefined): void
  restore(): void
}

export function createNativeViewport(
  native: HTMLElement | null | undefined,
  { className = '' }: NativeViewportOptions = {},
): NativeViewport {
  let element: HTMLElement | undefined
  let anchor: Comment | undefined

  return {
    get element() {
      return element
    },
    mount(parent) {
      if (!native || !parent) return

      if (!anchor) {
        anchor = document.createComment('native-viewport-origin')
        native.before(anchor)
      }

      if (!element || (!element.isConnected && parent.isConnected)) {
        element = createUIElement('div')
        element.classList.add(...className.split(/\s+/).filter(Boolean))
      }

      if (element.parentNode !== parent) parent.append(element)

      if (native.parentNode !== element) element.append(native)
    },
    restore() {
      if (!native || !anchor) return

      anchor.replaceWith(native)
      anchor = undefined
      element?.remove()
      element = undefined
    },
  }
}
