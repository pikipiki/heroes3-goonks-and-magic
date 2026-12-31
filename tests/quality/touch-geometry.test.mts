import { describe, expect, it } from 'vitest'
import {
  isPointerClick,
  localPointer,
  sameTouchGeometry,
  touchGeometry,
} from '../../web/touch-geometry.mjs'

import type { GeometryFixture } from './touch-geometry.test.types.mts'

const rect = {
  left: 20,
  top: 60,
  right: 220,
  bottom: 160,
  width: 200,
  height: 100,
}

function fixture(initialRect = rect): GeometryFixture {
  const visualViewport = Object.assign(new EventTarget(), {
    width: 360,
    height: 740,
    offsetLeft: 0,
    offsetTop: 0,
    scale: 1,
  })
  const viewport = Object.assign(new EventTarget(), {
    innerWidth: 360,
    innerHeight: 740,
    visualViewport,
  })
  const element = {
    ownerDocument: { defaultView: viewport },
    clientWidth: 400,
    clientHeight: 200,
    getBoundingClientRect: () => initialRect,
  }

  return { element, viewport, visualViewport }
}

describe('Touch coordinates', () => {
  it('uses the element’s current CSS scales', () => {
    const { element } = fixture()

    expect(localPointer(element, { clientX: 120, clientY: 110 })).toEqual({
      x: 200,
      y: 100,
    })
  })

  it.each([
    { ...rect, width: 0 },
    { ...rect, height: 0 },
  ])('ignores a collapsed target', (collapsed) => {
    expect(
      localPointer(fixture(collapsed).element, { clientX: 120, clientY: 110 }),
    ).toBeNull()
  })

  it('derives rectangle dimensions from its edges when no window is attached', () => {
    const element = {
      getBoundingClientRect: () => ({
        left: 20,
        top: 60,
        right: 220,
        bottom: 160,
      }),
    }

    expect(touchGeometry(element)).toEqual({
      left: 20,
      top: 60,
      width: 200,
      height: 100,
      revision: 0,
    })
  })

  it('allows subpixel movement but rejects a moved or missing touch origin', () => {
    const movingRect = { ...rect }
    const { element } = fixture(movingRect)
    const before = touchGeometry(element)

    expect(sameTouchGeometry(element, null)).toBe(false)

    movingRect.left += 0.5

    expect(sameTouchGeometry(element, before)).toBe(true)

    movingRect.left += 0.5

    expect(sameTouchGeometry(element, before)).toBe(false)
  })

  it('rejects a touch after visual viewport scrolling or orientation changes', () => {
    const { element, viewport, visualViewport } = fixture()
    const before = touchGeometry(element)

    viewport.dispatchEvent(new Event('resize'))

    expect(sameTouchGeometry(element, before)).toBe(true)

    visualViewport.offsetTop = 34
    visualViewport.dispatchEvent(new Event('scroll'))

    expect(sameTouchGeometry(element, before)).toBe(false)

    const afterScroll = touchGeometry(element)

    viewport.dispatchEvent(new Event('orientationchange'))

    expect(sameTouchGeometry(element, afterScroll)).toBe(false)
  })

  it('detects an unannounced resize on browsers without VisualViewport', () => {
    const { element, viewport } = fixture()

    delete viewport.visualViewport

    const before = touchGeometry(element)

    viewport.innerHeight = 700

    expect(sameTouchGeometry(element, before)).toBe(false)
  })
})

it.each([
  [{ detail: 1 }, true],
  [{ detail: 0, pointerType: 'touch' }, true],
  [{ detail: 0, sourceCapabilities: { firesTouchEvents: true } }, true],
  [{ detail: 0 }, false],
])(
  'distinguishes pointer activation from a keyboard click (%j)',
  (event, pointer) => {
    expect(isPointerClick(event)).toBe(pointer)
  },
)
