import { it, expect, vi, afterEach } from 'vitest'
import { protectMenuButtons } from '../../web/menu-press.mjs'
import { bindPress, protectTouchClicks } from '../../web/mobile-press.mjs'

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function stubButtonGeometry(
  button,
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
) {
  Object.defineProperty(button, 'getBoundingClientRect', {
    configurable: true,
    value: () => rect,
  })
}

function dispatchPointer(target, type, props = {}) {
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

function createMenuHarness() {
  const root = document.createElement('section')
  const button = document.createElement('button')
  const direct = document.createElement('button')
  direct.dataset.directPress = 'true'
  const nativeBtn = document.createElement('button')
  nativeBtn.setAttribute('data-native-click', '')
  const outside = document.createElement('button')
  root.append(button, direct, nativeBtn)
  document.body.append(root, outside)
  stubButtonGeometry(button)
  button.setPointerCapture = vi.fn(() => {
    throw new Error('unsupported')
  })
  button.releasePointerCapture = vi.fn(() => {
    throw new Error('unsupported')
  })
  return { root, button, direct, nativeBtn, outside }
}

it('activates primary tap and shields delayed clicks in protectMenuButtons', () => {
  const { root, button, direct, nativeBtn, outside } = createMenuHarness()
  let now = 100
  const activated = []
  protectMenuButtons(root, (entry) => activated.push(entry), {
    clock: () => now,
  })

  dispatchPointer(button, 'pointerdown')
  dispatchPointer(button, 'pointerup', { pointerId: 99 })
  dispatchPointer(button, 'pointerup')
  expect(activated).toEqual([button])

  const shieldedInside = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    detail: 1,
  })
  button.dispatchEvent(shieldedInside)
  expect(shieldedInside.defaultPrevented).toBe(true)

  const shieldedOutside = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    detail: 0,
  })
  Object.defineProperty(shieldedOutside, 'pointerType', { value: 'touch' })
  outside.dispatchEvent(shieldedOutside)
  expect(shieldedOutside.defaultPrevented).toBe(true)

  const penInside = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    detail: 0,
  })
  Object.defineProperty(penInside, 'pointerType', { value: 'pen' })
  button.dispatchEvent(penInside)
  expect(penInside.defaultPrevented).toBe(true)

  now = 2000
  button.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }),
  )
  button.disabled = true
  button.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }),
  )
  button.disabled = false
  root.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }),
  )
  nativeBtn.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }),
  )
  direct.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }),
  )
  expect(activated).toEqual([button, button, nativeBtn])
})

it('handles menu pointer cancellations, wheel blocking and nativeClick mode', () => {
  const { root, button, direct, outside } = createMenuHarness()
  let contextKey = 'a'
  const activated = []
  const controller = protectMenuButtons(
    root,
    (entry) => activated.push(entry),
    { context: () => contextKey },
  )

  dispatchPointer(direct, 'pointerdown')
  dispatchPointer(button, 'pointerdown', { isPrimary: false })
  dispatchPointer(button, 'pointerdown')
  dispatchPointer(button, 'lostpointercapture', { pointerId: 99 })
  dispatchPointer(button, 'lostpointercapture', { pointerId: 1 })
  dispatchPointer(button, 'pointerdown')
  dispatchPointer(button, 'pointercancel')
  dispatchPointer(button, 'pointerdown')
  contextKey = 'b'
  dispatchPointer(button, 'pointerup')
  expect(activated).toHaveLength(0)

  const stopSpy = vi.fn()
  document.body.addEventListener('wheel', stopSpy)
  root.dispatchEvent(new Event('wheel', { bubbles: true }))
  expect(stopSpy).not.toHaveBeenCalled()
  controller.cancel()

  const penOutside = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    detail: 0,
  })
  Object.defineProperty(penOutside, 'pointerType', { value: 'pen' })
  outside.dispatchEvent(penOutside)
  expect(penOutside.defaultPrevented).toBe(true)
  dispatchPointer(outside, 'pointerdown')

  const nativeRoot = document.createElement('div')
  const nativeTarget = document.createElement('button')
  nativeRoot.append(nativeTarget)
  document.body.append(nativeRoot)
  protectMenuButtons(nativeRoot, (entry) => activated.push(entry), {
    nativeClick: true,
  })
  dispatchPointer(nativeTarget, 'pointerdown')
  nativeTarget.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }),
  )
  expect(activated).toEqual([nativeTarget])
})

it('leaves MUI accordion pointer and activation events to the component', () => {
  const { root, button } = createMenuHarness()
  const delegated = vi.fn()
  const component = vi.fn()
  button.dataset.uiAccordionSummary = ''
  button.addEventListener('click', component)
  protectMenuButtons(root, delegated)
  expect(dispatchPointer(button, 'pointerdown').defaultPrevented).toBe(false)
  dispatchPointer(button, 'pointerup')
  button.click()
  expect(component).toHaveBeenCalledOnce()
  expect(delegated).not.toHaveBeenCalled()
  expect(button.setPointerCapture).not.toHaveBeenCalled()
})

it('binds direct pointer release, keyboard fallback and guards compatibility clicks', () => {
  const button = document.createElement('button')
  document.body.append(button)
  stubButtonGeometry(button)
  button.setPointerCapture = vi.fn()
  button.hasPointerCapture = vi.fn(() => true)
  button.releasePointerCapture = vi.fn()
  let clickHandler = null
  const origAdd = button.addEventListener.bind(button)
  button.addEventListener = (type, listener, options) => {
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
  clickHandler({ detail: 0, isTrusted: true, stopPropagation: vi.fn() })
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
