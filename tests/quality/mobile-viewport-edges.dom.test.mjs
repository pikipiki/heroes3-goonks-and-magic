import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  anchorMobileViewport,
  coalesceViewportResize,
  createMapPan,
  isLandscapeOrientation,
} from '../../web/mobile-viewport.mjs'

function makeFakeWindow(overrides = {}) {
  const listeners = new Map()
  const docListeners = new Map()

  const emit = (map, name) => {
    for (const handler of map.get(name) || []) handler()
  }

  const addTo = (map) => (name, handler) => {
    const list = map.get(name) || []

    list.push(handler)
    map.set(name, list)
  }

  const removeFrom = (map) => (name, handler) => {
    const list = map.get(name) || []

    map.set(
      name,
      list.filter((item) => item !== handler),
    )
  }

  const probe = {
    style: {},
    setAttribute() {},
    remove() {},
    getBoundingClientRect: () => overrides.probeRect || { width: 0, height: 0 },
  }
  const doc = {
    hidden: false,
    activeElement: null,
    documentElement: {
      clientWidth: overrides.clientWidth ?? 0,
      clientHeight: overrides.clientHeight ?? 0,
    },
    body: { append() {} },
    createElement: overrides.noProbe ? undefined : () => probe,
    addEventListener: addTo(docListeners),
    removeEventListener: removeFrom(docListeners),
    emit: (name) => emit(docListeners, name),
  }
  const win = {
    innerWidth: 390,
    innerHeight: 844,
    scrollX: 0,
    scrollY: 0,
    navigator: { userAgent: '' },
    screen: { width: 390, height: 844, orientation: {} },
    document: doc,
    requestAnimationFrame: (callback) => {
      callback()

      return 1
    },
    addEventListener: addTo(listeners),
    removeEventListener: removeFrom(listeners),
    emit: (name) => emit(listeners, name),
    ...overrides,
  }

  if (overrides.document) Object.assign(doc, overrides.document)

  return win
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('uses default requestAnimationFrame schedulers and ignores subpixel zero pans', () => {
  const frames = []

  vi.stubGlobal('requestAnimationFrame', (callback) => {
    frames.push(callback)

    return frames.length
  })

  const applied = []
  const trigger = coalesceViewportResize(
    () => ({ width: 320, height: 568 }),
    (size) => applied.push(size),
  )

  trigger()
  frames.shift()()

  expect(applied).toEqual([{ width: 320, height: 568 }])

  const sent = []
  const pan = createMapPan((delta) => sent.push(delta))

  pan.add(0.1, 0.1)
  frames.shift()()

  expect(sent).toEqual([])

  pan.add(1.4, -0.2)
  frames.shift()()

  expect(sent).toEqual([{ x: 2, y: 0 }])

  expect(typeof isLandscapeOrientation()).toBe('boolean')
  expect(isLandscapeOrientation({ navigator: {} })).toBe(false)
})

it('handles hidden documents, zero sizes, missing probe/viewport/timers and wake/orientation timers', () => {
  const root = { style: {} }
  const win = makeFakeWindow({
    noProbe: true,
    innerWidth: 0,
    innerHeight: 0,
    document: { hidden: true },
  })
  const handle = anchorMobileViewport(root, win)

  expect(root.style.width).toBeUndefined()

  win.document.hidden = false
  handle.update()

  expect(root.style.width).toBeUndefined()

  win.innerWidth = 400
  win.innerHeight = 700
  win.emit('pageshow')
  win.emit('pageshow')
  win.document.hidden = true
  vi.advanceTimersByTime(100)
  win.document.hidden = false
  vi.advanceTimersByTime(2600)

  win.emit('orientationchange')
  win.document.hidden = true
  vi.advanceTimersByTime(60)
  win.document.hidden = false
  vi.advanceTimersByTime(2600)

  expect(root.style.width).toBe('400px')

  handle.dispose()
})

it('handles portrait repair, css viewport clamp, auto-scaling, Android clamps and notch sides', () => {
  const root = { style: {}, dataset: {} }
  const win = makeFakeWindow({
    innerWidth: 400,
    innerHeight: 800,
    clientWidth: 400,
    clientHeight: 800,
    orientation: 0,
    visualViewport: { width: 800, height: 400, scale: 1, offsetTop: 0 },
  })
  const handle = anchorMobileViewport(root, win)

  expect(root.dataset.orientation).toBe('portrait')
  expect(root.dataset.notchSide).toBe('top')

  win.orientation = -90
  win.innerWidth = 800
  win.innerHeight = 400
  win.document.documentElement.clientWidth = 800
  win.document.documentElement.clientHeight = 400
  win.visualViewport = { width: 800, height: 360, scale: 1, offsetTop: 0 }
  win.document.createElement = () => ({
    style: {},
    setAttribute() {},
    remove() {},
    getBoundingClientRect: () => ({ width: 800, height: 400 }),
  })
  handle.dispose()

  const cssWin = makeFakeWindow({
    innerWidth: 800,
    innerHeight: 400,
    clientWidth: 800,
    clientHeight: 400,
    orientation: -90,
    probeRect: { width: 800, height: 400 },
    visualViewport: { width: 800, height: 350, scale: 1, offsetTop: 0 },
  })
  const cssHandle = anchorMobileViewport(root, cssWin)

  expect(root.style.height).toBe('350px')
  expect(root.dataset.notchSide).toBe('right')

  cssHandle.dispose()

  const autoWin = makeFakeWindow({
    innerWidth: 400,
    innerHeight: 800,
    clientWidth: 400,
    clientHeight: 800,
    visualViewport: { width: 800, height: 400, scale: 0.5, offsetTop: 0 },
  })
  const autoHandle = anchorMobileViewport(root, autoWin)

  expect(root.dataset.orientation).toBe('landscape')

  Object.assign(autoWin.visualViewport, { width: 400, height: 700, scale: 0.5 })
  autoHandle.update()

  expect(root.style.height).toBe('350px')

  autoHandle.dispose()
})

it('handles zoomed rotation, Android portrait/oversized clamps and non-overlapping input editing', () => {
  const root = { style: {}, dataset: {} }
  const androidWin = makeFakeWindow({
    innerWidth: 500,
    innerHeight: 900,
    clientWidth: 500,
    clientHeight: 900,
    navigator: { userAgent: 'Mozilla/5.0 Android' },
    screen: {
      width: 390,
      height: 844,
      orientation: { type: 'portrait-primary' },
    },
    visualViewport: { width: 500, height: 900, scale: 1, offsetTop: 0 },
  })
  const androidHandle = anchorMobileViewport(root, androidWin)

  expect(root.style.width).toBe('390px')
  expect(root.style.height).toBe('844px')

  Object.assign(androidWin.visualViewport, {
    width: 390,
    height: 500,
    scale: 1,
  })
  androidWin.document.activeElement = {
    tagName: 'INPUT',
    getBoundingClientRect: () => ({ top: 20, bottom: 60 }),
  }
  androidHandle.update()

  expect(root.style.top).toBe('0px')

  androidWin.document.activeElement = null
  androidWin.screen.orientation.type = 'landscape-secondary'
  androidWin.document.documentElement.clientWidth = 844
  androidWin.document.documentElement.clientHeight = 390
  androidWin.innerWidth = 844
  androidWin.innerHeight = 390
  Object.assign(androidWin.visualViewport, {
    width: 844,
    height: 390,
    scale: 2,
  })
  androidHandle.update()

  expect(root.dataset.notchSide).toBe('right')

  androidHandle.dispose()
})

it('falls back to the physical orientation when the device viewport is inverted and layout measurements are missing', () => {
  const root = { style: {}, dataset: {} }
  const browser = makeFakeWindow({
    orientation: 90,
    innerWidth: 0,
    innerHeight: 0,
    visualViewport: { width: 380, height: 710, scale: 1 },
  })
  const handle = anchorMobileViewport(root, browser)

  expect(root.dataset.orientation).toBe('landscape')
  expect(root.style.width).toBe('710px')
  expect(root.style.height).toBe('380px')

  handle.dispose()
})

it('uses the landscape viewport when rotating with the troop experience slider focused', () => {
  const root = { style: {}, dataset: {} }
  const probeRect = { width: 390, height: 844 }
  const browser = makeFakeWindow({
    orientation: 0,
    probeRect,
    visualViewport: { width: 390, height: 844, scale: 1 },
  })
  const handle = anchorMobileViewport(root, browser)

  browser.document.activeElement = { tagName: 'INPUT', type: 'range' }
  browser.orientation = 90
  browser.innerWidth = 844
  browser.innerHeight = 390
  Object.assign(browser.visualViewport, { width: 844, height: 370 })
  browser.emit('orientationchange')

  expect(root.dataset.orientation).toBe('landscape')
  expect(root.style.width).toBe('844px')
  expect(root.style.height).toBe('370px')

  Object.assign(probeRect, { width: 844, height: 390 })
  browser.emit('resize')

  expect(root.style.height).toBe('370px')

  handle.dispose()
})

it('drops the remembered landscape dimensions when the keyboard stays open after rotation', () => {
  const root = { style: {}, dataset: {} }
  const browser = makeFakeWindow({
    orientation: 90,
    innerWidth: 820,
    innerHeight: 390,
    visualViewport: { width: 820, height: 390, scale: 1 },
  })
  const handle = anchorMobileViewport(root, browser)

  expect(root.style.width).toBe('820px')

  browser.document.activeElement = { tagName: 'INPUT' }
  browser.orientation = 0
  browser.innerWidth = 390
  browser.innerHeight = 844
  Object.assign(browser.visualViewport, { width: 390, height: 600 })
  browser.emit('orientationchange')

  expect(root.dataset.orientation).toBe('portrait')
  expect(root.style.width).toBe('390px')
  expect(root.style.height).toBe('600px')

  handle.dispose()
})

it('ignores wake events in a background tab and resumes anchoring when it becomes visible', () => {
  const root = { style: {}, dataset: {} }
  const browser = makeFakeWindow({ scrollTo: vi.fn() })
  const handle = anchorMobileViewport(root, browser)

  browser.document.hidden = true
  browser.innerWidth = 360
  browser.emit('pageshow')

  expect(browser.scrollTo).not.toHaveBeenCalled()
  expect(root.style.width).toBe('390px')

  browser.document.hidden = false
  browser.document.emit('visibilitychange')

  expect(browser.scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0)
  expect(root.style.width).toBe('360px')

  handle.dispose()
})

it('allows orientation detection without a browser global', () => {
  vi.stubGlobal('window', undefined)

  expect(isLandscapeOrientation()).toBe(false)
})
