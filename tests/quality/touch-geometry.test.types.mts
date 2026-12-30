type VisualArea = EventTarget & {
  width: number
  height: number
  offsetLeft: number
  offsetTop: number
  scale: number
}
type TestViewport = EventTarget & {
  innerWidth: number
  innerHeight: number
  visualViewport?: VisualArea
}

export interface GeometryFixture {
  visualViewport: VisualArea
  viewport: TestViewport
  element: {
    ownerDocument: { defaultView: TestViewport }
    clientWidth: number
    clientHeight: number
    getBoundingClientRect(): Pick<
      DOMRect,
      'left' | 'top' | 'right' | 'bottom' | 'width' | 'height'
    >
  }
}
