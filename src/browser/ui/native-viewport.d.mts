export interface NativeViewport {
  readonly element: HTMLElement | undefined
  readonly mount: (parent: Element | null) => void
  readonly restore: () => void
}

export declare function createNativeViewport(
  native: Element | null,
  options?: { readonly className?: string },
): NativeViewport
