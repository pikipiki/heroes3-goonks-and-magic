import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  touchGeometry,
  sameTouchGeometry,
  localPointer,
  isPointerClick,
} from '../web/touch-geometry.mjs'
import type {
  ViewportSetup,
  TouchFixture,
  TouchRectangle,
} from './touch-geometry.test.types.mts'

declare const Object: ViewportSetup

function fixture(): TouchFixture {
  const win = new EventTarget()

  Object.assign(win, {
    innerWidth: 390,
    innerHeight: 844,
    visualViewport: Object.assign(new EventTarget(), {
      width: 390,
      height: 844,
      offsetLeft: 0,
      offsetTop: 0,
      scale: 1,
    }),
  })

  let rect = { left: 12, top: 100, width: 390, height: 600 }
  const element = {
    ownerDocument: { defaultView: win },
    clientWidth: 780,
    clientHeight: 1200,
    getBoundingClientRect: () => rect,
  }

  return {
    win,
    element,
    setRect: (r: TouchRectangle): TouchRectangle => (rect = r),
  }
}

test('Canvas pointers use current CSS rectangle, including scaled or shifted content', () => {
  const { element, setRect } = fixture()

  assert.deepEqual(localPointer(element, { clientX: 207, clientY: 400 }), {
    x: 390,
    y: 600,
  })
  setRect({ left: 26, top: 64, width: 195, height: 300 })
  assert.deepEqual(localPointer(element, { clientX: 123.5, clientY: 214 }), {
    x: 390,
    y: 600,
  })
})
test('A gesture started before a round trip through landscape stays invalid', () => {
  const { win, element } = fixture(),
    before = touchGeometry(element)

  Object.assign(win, { innerWidth: 844, innerHeight: 390 })
  win.dispatchEvent(new Event('resize'))
  Object.assign(win, { innerWidth: 390, innerHeight: 844 })
  win.dispatchEvent(new Event('resize'))
  assert.equal(sameTouchGeometry(element, before), false)
})
test('Duplicate viewport notifications do not invalidate a fresh tap', () => {
  const { win, element } = fixture(),
    before = touchGeometry(element)

  for (let i = 0; i < 30; i++) win.dispatchEvent(new Event('resize'))

  assert.equal(sameTouchGeometry(element, before), true)
  win.visualViewport.offsetTop = 36
  win.visualViewport.dispatchEvent(new Event('scroll'))
  assert.equal(sameTouchGeometry(element, before), false)
})
test('Touch compatibility clicks with zero detail stay distinct from keyboard activation', () => {
  assert(isPointerClick({ detail: 0, pointerType: 'touch' }))
  assert(
    isPointerClick({
      detail: 0,
      sourceCapabilities: { firesTouchEvents: true },
    }),
  )
  assert(isPointerClick({ detail: 1 }))
  assert.equal(isPointerClick({ detail: 0 }), false)
})
