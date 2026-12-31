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
