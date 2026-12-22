import { it, expect, vi, afterEach } from 'vitest'
import { protectBattleControls } from '../../web/battle-controls.mjs'
import {
  isMobileLayout,
  configureMobileSource,
  createCanvasSizer,
} from '../../web/mobile-render.mjs'
import {
  signalCancelable,
  signalElement,
  signalPointer,
} from './dom-signal-fixtures.mjs'
import { setupPlayer } from './panel-player-fixtures.mjs'
import { playerHand } from './touch-player-fixtures.mjs'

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

it('protects battle control release, guards layout shift and suppresses compatibility clicks', async () => {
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

  const finger = playerHand(button)
  const [first, second] = [finger('A'), finger('B')]
  first.press(30, 20)
  signalPointer(button, 'pointerup', { pointerId: 99 })
  expect(clicked).toBe(0)
  first.release(30, 20)
  expect(clicked).toBe(1)

  const compatibilityClick = signalPointer(button, 'click', { detail: 1 })
  expect(compatibilityClick.defaultPrevented).toBe(true)
  expect(clicked).toBe(1)

  first.press(30, 20)
  expect(second.press(30, 20).defaultPrevented).toBe(true)
  first.release(30, 20)
  second.release(30, 20)
  expect(clicked).toBe(1)

  await setupPlayer().pointer({ keys: '[MouseRight]', target: button })
  for (const interruption of ['pointercancel', 'lostpointercapture']) {
    first.press(30, 20)
    signalPointer(button, interruption, { pointerId: 99 })
    signalPointer(button, interruption, { pointerId: first.contact() })
    first.release(30, 20)
  }
  expect(clicked).toBe(1)

  first.press(30, 20)
  root.dataset.sheet = 'army'
  first.release(30, 20)
  expect(clicked).toBe(1)

  button.hasPointerCapture = vi.fn(() => false)
  first.press(30, 20)
  first.release(500, 20)
  expect(clicked).toBe(1)

  root.dataset.mode = 'map'
  signalPointer(button, 'pointerdown', { button: 0, isPrimary: true })
  guard.cancel()
  expect(document.head.lastElementChild.href).toMatch(/battle-controls\.css$/u)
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

  const lostEvent = signalCancelable(canvas, 'webglcontextlost')
  expect(lostEvent.defaultPrevented).toBe(true)

  const resizeSpy = vi.fn(() => {
    throw new Error('resize')
  })
  window.Module = { _vcmiOnCanvasResize: resizeSpy }
  signalElement(canvas, 'webglcontextrestored')
  expect(resizeSpy).toHaveBeenCalledTimes(1)
  delete window.Module
  signalElement(canvas, 'webglcontextrestored')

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
