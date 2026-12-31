export interface TouchViewport
  extends Pick<Window, 'innerWidth' | 'innerHeight'>, EventTarget {
  readonly visualViewport?:
    | (EventTarget &
        Pick<
          VisualViewport,
          'width' | 'height' | 'offsetLeft' | 'offsetTop' | 'scale'
        >)
    | null
}

export interface PointerSurface extends Pick<
  Element,
  'clientWidth' | 'clientHeight'
> {
  getBoundingClientRect(): Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>
}

export type TouchBounds = Pick<DOMRect, 'left' | 'top'> &
  (
    | { readonly width: number; readonly right?: number }
    | { readonly width?: never; readonly right: number }
  ) &
  (
    | { readonly height: number; readonly bottom?: number }
    | { readonly height?: never; readonly bottom: number }
  )
