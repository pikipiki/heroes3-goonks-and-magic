import type { TouchViewport } from '../src/browser/touch-geometry.types.mts'

type ViewportDimensions = Pick<TouchViewport, 'innerWidth' | 'innerHeight'> & {
  visualViewport: EventTarget & {
    width: number
    height: number
    offsetTop: number
    offsetLeft: number
    scale: number
  }
}

export interface ViewportSetup {
  assign(
    target: EventTarget,
    dimensions: ViewportDimensions,
  ): asserts target is EventTarget & ViewportDimensions
  assign<Target extends object, Fields extends object>(
    target: Target,
    fields: Fields,
  ): Target & Fields
}
export type TouchRectangle = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>
export interface TouchFixture {
  win: EventTarget & ViewportDimensions
  element: {
    ownerDocument: { defaultView: EventTarget & ViewportDimensions }
    clientWidth: number
    clientHeight: number
    getBoundingClientRect(): TouchRectangle
  }
  setRect(rectangle: TouchRectangle): TouchRectangle
}
