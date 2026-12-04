import { it, expect, vi, afterEach } from 'vitest'
import { protectBattleControls } from '../../web/battle-controls.mjs'
import {
  isMobileLayout,
  configureMobileSource,
  createCanvasSizer,
} from '../../web/mobile-render.mjs'

afterEach(() => {
  document.body.innerHTML = ''
  document.head.innerHTML = ''
  delete window.Module
  delete window.goonkMobileActive
  vi.restoreAllMocks()
})

function stubRect(node, rect) {
  Object.defineProperty(node, 'getBoundingClientRect', {
    configurable: true,
    value: () => rect,
  })
}

function firePointer(target, type, props = {}) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.assign(event, {
    pointerId: 1,
    button: 0,
    isPrimary: true,
    clientX: 30,
    clientY: 20,
    ...props,
  })
  target.dispatchEvent(event)
  return event
}

it('protects battle control release, guards layout shift and suppresses compatibility clicks', () => {
  const root = document.createElement('div')
  root.dataset.mode = 'battle'
  const nav = document.createElement('nav')
  nav.className = 'mobile-nav'
  const button = document.createElement('button')
  nav.append(button)
  root.append(nav)
  document.body.append(root)
  stubRect(button, {
    left: 10,
    top: 10,
    right: 90,
    bottom: 58,
    width: 80,
    height: 48,
  })
  button.setPointerCapture = vi.fn(() => {
    throw new Error('unsupported')
  })
  button.hasPointerCapture = vi.fn(() => true)
  button.releasePointerCapture = vi.fn(() => {
    throw new Error('unsupported')
  })

  let clicked = 0
  button.addEventListener('click', () => {
    clicked += 1
  })
  const guard = protectBattleControls(root)

  firePointer(button, 'pointerdown')
  firePointer(button, 'pointerup', { pointerId: 99 })
  firePointer(button, 'pointerup')
  expect(clicked).toBe(1)

  const compat = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    detail: 1,
  })
  button.dispatchEvent(compat)
  expect(compat.defaultPrevented).toBe(true)
  expect(clicked).toBe(1)

  const secondary = firePointer(button, 'pointerdown', { isPrimary: false })
  expect(secondary.defaultPrevented).toBe(true)

  firePointer(button, 'pointerdown', { button: 2 })
  firePointer(button, 'pointerdown')
  firePointer(button, 'pointercancel', { pointerId: 99 })
  firePointer(button, 'pointercancel', { pointerId: 1 })
  firePointer(button, 'pointerdown')
  firePointer(button, 'lostpointercapture', { pointerId: 99 })
  firePointer(button, 'lostpointercapture', { pointerId: 1 })

  firePointer(button, 'pointerdown')
  root.dataset.sheet = 'army'
  firePointer(button, 'pointerup')
  expect(clicked).toBe(1)

  button.hasPointerCapture = vi.fn(() => false)
  firePointer(button, 'pointerdown')
  firePointer(button, 'pointerup', { clientX: 500 })
  expect(clicked).toBe(1)

  root.dataset.mode = 'map'
  firePointer(button, 'pointerdown')
  guard.cancel()
  expect(
    document.head.querySelector('link[href*="battle-controls.css"]'),
  ).not.toBeNull()
})

it('detects mobile layout, configures preserveDrawingBuffer and settles canvas sizing', () => {
  const desktopWin = {
    location: { search: '?mobile=0' },
    navigator: { userAgent: 'Desktop' },
    matchMedia: () => ({ matches: true }),
  }
  expect(isMobileLayout(desktopWin)).toBe(false)
  expect(isMobileLayout(desktopWin)).toBe(false)

  const forcedWin = {
    location: { search: '?mobile=1' },
    navigator: { userAgent: 'Desktop' },
    matchMedia: () => ({ matches: false }),
  }
  expect(isMobileLayout(forcedWin)).toBe(true)

  const androidWin = {
    location: { search: '' },
    navigator: { userAgent: 'Mozilla Android' },
    matchMedia: () => ({ matches: false }),
  }
  expect(isMobileLayout(androidWin)).toBe(true)

  const mediaWin = {
    location: { search: '' },
    navigator: { userAgentData: { mobile: false } },
    matchMedia: () => ({ matches: true }),
  }
  expect(isMobileLayout(mediaWin)).toBe(true)

  window.goonkMobileActive = true
  const rawGetContext = vi.fn(() => ({}))
  const canvas = document.createElement('canvas')
  canvas.getContext = rawGetContext
  configureMobileSource(null, true)
  configureMobileSource(canvas, false)
  configureMobileSource(canvas)
  configureMobileSource(canvas)
  canvas.getContext('webgl2', { alpha: false })
  canvas.getContext('2d', { alpha: true })
  expect(rawGetContext).toHaveBeenNthCalledWith(1, 'webgl2', {
    alpha: false,
    preserveDrawingBuffer: true,
  })
  expect(rawGetContext).toHaveBeenNthCalledWith(2, '2d', { alpha: true })

  const lostEvent = new Event('webglcontextlost', { cancelable: true })
  canvas.dispatchEvent(lostEvent)
  expect(lostEvent.defaultPrevented).toBe(true)

  const resizeSpy = vi.fn(() => {
    throw new Error('resize')
  })
  window.Module = { _vcmiOnCanvasResize: resizeSpy }
  canvas.dispatchEvent(new Event('webglcontextrestored'))
  expect(resizeSpy).toHaveBeenCalledTimes(1)
  delete window.Module
  canvas.dispatchEvent(new Event('webglcontextrestored'))

  const bareCanvas = { getContext: vi.fn() }
  configureMobileSource(bareCanvas, true)
  bareCanvas.getContext('webgl')

  let now = 0
  const sizer = createCanvasSizer({ clock: () => now, settleMs: 100 })
  const surface = { width: 0, height: 0 }
  expect(sizer.fit(surface, 200, 100)).toEqual({ x: 1, y: 1 })
  expect(surface).toEqual({ width: 200, height: 100 })
  now = 50
  expect(sizer.fit(surface, 300, 150, 2)).toEqual({
    x: 200 / 300,
    y: 100 / 150,
  })
  now = 200
  sizer.fit(surface, 300, 150, 2)
  expect(surface).toEqual({ width: 600, height: 300 })
  sizer.fit(surface, 300, 150, 2)
  sizer.release(surface)
  expect(surface).toEqual({ width: 0, height: 0 })
  sizer.release(surface)

  const defaultSizer = createCanvasSizer()
  defaultSizer.fit({ width: 0, height: 0 }, 100, 100)
})
