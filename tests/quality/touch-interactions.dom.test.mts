import { required } from '../../src/browser/required-value.mts'
import { it, expect, vi, afterEach } from 'vitest'
import { bindPress, protectTouchClicks } from '../../web/mobile-press.mjs'

import type { ClickEventLike } from './touch-interactions.dom.test.types.mts'

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function stubButtonGeometry(
  button: HTMLButtonElement,
  rect = {
    x: 10,
    y: 10,
    left: 10,
    top: 10,
    right: 110,
    bottom: 58,
    width: 100,
    height: 48,
  },
): void {
  Object.defineProperty(button, 'getBoundingClientRect', {
    configurable: true,
    value: () => rect,
  })
}

function dispatchPointer(
  target: HTMLElement,
  type: string,
  props: Record<string, unknown> = {},
): Event {
  const event = new Event(type, { bubbles: true, cancelable: true })

  Object.assign(event, {
    pointerId: 1,
    button: 0,
    isPrimary: true,
    clientX: 40,
    clientY: 30,
    ...props,
  })
  target.dispatchEvent(event)

  return event
}

it('binds direct pointer release, keyboard fallback and guards compatibility clicks', () => {
  const button = document.createElement('button')

  document.body.append(button)
  stubButtonGeometry(button)
  button.setPointerCapture = vi.fn()
  button.hasPointerCapture = vi.fn(() => true)
  button.releasePointerCapture = vi.fn()

  let clickHandler: ((event: ClickEventLike) => void) | null = null
  const origAdd = button.addEventListener.bind(button)

  button.addEventListener = (
    type: string,
    listener: ((event: ClickEventLike) => void) &
      EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void => {
    if (type === 'click') clickHandler = listener

    return origAdd(type, listener, options)
  }

  const now = 500
  let count = 0

  bindPress(
    button,
    () => {
      count += 1
    },
    { clock: () => now },
  )

  expect(button.dataset.directPress).toBe('true')

  dispatchPointer(button, 'pointerdown', { button: 2 })
  dispatchPointer(button, 'pointerdown')
  dispatchPointer(button, 'pointerup', { pointerId: 2 })
  dispatchPointer(button, 'pointerup')

  expect(count).toBe(1)

  button.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }),
  )
  required<(event: ClickEventLike) => void>(
    clickHandler,
    'click handler',
  )({ detail: 0, isTrusted: true, stopPropagation: vi.fn() })

  expect(count).toBe(1)

  button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
  button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  button.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }),
  )

  expect(count).toBe(2)

  dispatchPointer(button, 'pointerdown')
  dispatchPointer(button, 'pointercancel')
  dispatchPointer(button, 'pointerup')
  dispatchPointer(button, 'pointerdown')
  dispatchPointer(button, 'pointerup', { clientX: 500 })
  button.disabled = true
  dispatchPointer(button, 'pointerdown')
  button.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }))

  expect(count).toBe(2)

  const fallbackBtn = document.createElement('button')

  document.body.append(fallbackBtn)
  stubButtonGeometry(fallbackBtn)
  fallbackBtn.setPointerCapture = vi.fn(() => {
    throw new Error('no capture')
  })
  fallbackBtn.hasPointerCapture = vi.fn(() => {
    throw new Error('no capture')
  })
  bindPress(fallbackBtn, () => {})
  dispatchPointer(fallbackBtn, 'pointerdown')
  dispatchPointer(fallbackBtn, 'pointerup')
})

it('protects delegated touch clicks across movement, context switches and blur', () => {
  const root = document.createElement('main')
  const button = document.createElement('button')

  root.append(button)
  document.body.append(root)
  stubButtonGeometry(button)
  button.setPointerCapture = vi.fn(() => {
    throw new Error('unsupported')
  })
  button.releasePointerCapture = vi.fn(() => {
    throw new Error('unsupported')
  })

  const now = 100
  let contextKey = 'map'
  let clicked = 0

  button.addEventListener('click', () => {
    clicked += 1
  })

  const guard = protectTouchClicks(root, {
    context: () => contextKey,
    clock: () => now,
  })

  dispatchPointer(button, 'pointerdown')
  dispatchPointer(button, 'pointerup', { pointerId: 99 })
  dispatchPointer(button, 'pointerup')

  expect(clicked).toBe(1)

  const blockedClick = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    detail: 1,
  })

  button.dispatchEvent(blockedClick)

  expect(blockedClick.defaultPrevented).toBe(true)
  expect(clicked).toBe(1)

  root.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }))
  button.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }),
  )

  expect(clicked).toBe(2)

  dispatchPointer(button, 'pointerdown')
  dispatchPointer(button, 'pointercancel')
  dispatchPointer(button, 'pointerdown')
  contextKey = 'town'
  dispatchPointer(button, 'pointerup')
  dispatchPointer(button, 'pointerdown')
  window.dispatchEvent(new Event('blur'))
  dispatchPointer(button, 'pointerup')
  dispatchPointer(root, 'pointerdown', { button: 2 })

  expect(clicked).toBe(2)

  guard.cancel()

  const defaultRoot = document.createElement('div')
  const defaultBtn = document.createElement('button')

  defaultRoot.append(defaultBtn)
  document.body.append(defaultRoot)
  stubButtonGeometry(defaultBtn)
  protectTouchClicks(defaultRoot)
  dispatchPointer(defaultBtn, 'pointerdown')
  dispatchPointer(defaultBtn, 'pointerup')

  const noCaptureBtn = document.createElement('button')

  document.body.append(noCaptureBtn)
  stubButtonGeometry(noCaptureBtn)
  noCaptureBtn.hasPointerCapture = vi.fn(() => false)
  noCaptureBtn.setPointerCapture = vi.fn()
  bindPress(noCaptureBtn, () => {})
  dispatchPointer(noCaptureBtn, 'pointerdown')
  dispatchPointer(noCaptureBtn, 'pointerup')
})
