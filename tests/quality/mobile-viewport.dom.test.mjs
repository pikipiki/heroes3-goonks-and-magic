import { afterEach, expect, it, vi } from 'vitest'
import {
  anchorMobileViewport,
  coalesceViewportResize,
  createMapPan,
  enableFullscreenOnPlay,
  isLandscapeOrientation,
} from '../../web/mobile-viewport.mjs'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

function attachEmitter(target) {
  const map = new Map()

  target.addEventListener = (event, handler) => {
    map.set(event, [...(map.get(event) || []), handler])
  }
  target.removeEventListener = (event, handler) => {
    map.set(
      event,
      (map.get(event) || []).filter((item) => item !== handler),
    )
  }
  target.emit = (event, payload = {}) => {
    for (const handler of [...(map.get(event) || [])]) handler(payload)
  }

  return target
}

function makeFakeWindow(overrides = {}) {
  const probeRect = overrides.probeRect || { width: 0, height: 0 }
  const probeEl = {
    style: {},
    setAttribute: vi.fn(),
    remove: vi.fn(),
    getBoundingClientRect: () => probeRect,
  }
  const fakeDoc = attachEmitter({
    hidden: false,
    activeElement: null,
    fullscreenEnabled: true,
    fullscreenElement: null,
    documentElement: {
      clientWidth: 390,
      clientHeight: 844,
      requestFullscreen: vi.fn().mockResolvedValue(),
    },
    body: { append: vi.fn() },
    createElement: () => probeEl,
    ...overrides.document,
  })
  const fakeVp = attachEmitter({
    width: 390,
    height: 844,
    scale: 1,
    offsetTop: 0,
    pageLeft: 0,
    pageTop: 0,
    ...overrides.visualViewport,
  })
  const screenOrient = attachEmitter({
    type: 'portrait-primary',
    angle: 0,
    ...overrides.screenOrientation,
  })
  const rafQueue = []
  const fakeWin = attachEmitter({
    innerWidth: 390,
    innerHeight: 844,
    scrollX: 0,
    scrollY: 0,
    navigator: { userAgent: 'Mozilla/5.0 (iPhone)', standalone: false },
    screen: { width: 390, height: 844, orientation: screenOrient },
    document: fakeDoc,
    visualViewport: fakeVp,
    matchMedia: () => ({ matches: false }),
    scrollTo: vi.fn(),
    requestAnimationFrame: (callback) => rafQueue.push(callback),
    setInterval: vi.fn(() => 42),
    clearInterval: vi.fn(),
    ...overrides.window,
  })

  return {
    fakeWin,
    fakeDoc,
    fakeVp,
    screenOrient,
    probeRect,
    flushRaf: () => {
      while (rafQueue.length) rafQueue.shift()()
    },
  }
}

it('coalesces viewport resize, accumulates fractional map pan and detects orientations', () => {
  const applied = []
  let frame
  let dims = { w: 100, h: 200 }
  const trigger = coalesceViewportResize(
    () => dims,
    (size) => applied.push(size),
    { schedule: (callback) => (frame = callback) },
  )

  trigger()
  trigger()
  frame()
  trigger()
  frame()
  dims = { w: 200, h: 100 }
  trigger()
  frame()

  expect(applied).toEqual([
    { w: 100, h: 200 },
    { w: 200, h: 100 },
  ])

  const sent = []
  const pan = createMapPan((delta) => sent.push(delta), {
    schedule: (callback) => (frame = callback),
  })

  pan.add(0.4, 0)
  pan.add(0.4, 0.6)
  frame()

  expect(sent).toEqual([{ x: 1, y: 1 }])

  pan.add(5, 5)
  pan.cancel()
  frame()

  expect(sent).toHaveLength(1)

  expect(isLandscapeOrientation({ orientation: 90 })).toBe(true)
  expect(isLandscapeOrientation({ orientation: 0 })).toBe(false)
  expect(
    isLandscapeOrientation({
      navigator: { userAgent: 'iPhone' },
      screen: { orientation: { type: 'landscape-primary' } },
    }),
  ).toBe(true)
  expect(
    isLandscapeOrientation({
      navigator: { userAgent: 'Desktop' },
      matchMedia: (query) => ({ matches: query.includes('landscape') }),
    }),
  ).toBe(true)
  expect(
    isLandscapeOrientation({
      navigator: { userAgent: 'Desktop' },
      matchMedia: (query) => ({ matches: query.includes('portrait') }),
    }),
  ).toBe(false)
  expect(
    isLandscapeOrientation({ navigator: { userAgent: 'Desktop' } }, 800, 400),
  ).toBe(true)
  expect(
    isLandscapeOrientation({
      navigator: { userAgent: 'Desktop' },
      innerWidth: 800,
      innerHeight: 600,
    }),
  ).toBe(true)
  expect(
    isLandscapeOrientation({
      navigator: { userAgent: 'Desktop' },
      screen: { orientation: { type: 'landscape-secondary' } },
    }),
  ).toBe(true)
  expect(isLandscapeOrientation({ navigator: { userAgent: 'Desktop' } })).toBe(
    false,
  )
})

it('anchors viewport across inverted sizes, CSS dvh, auto-scaling, Android memory, keyboard editing and wake timers', () => {
  vi.useFakeTimers()

  const root = { style: {}, dataset: {} }
  const env = makeFakeWindow({
    probeRect: { width: 844, height: 390 },
    screenOrientation: { type: 'landscape-secondary', angle: 270 },
    window: {
      innerWidth: 844,
      innerHeight: 390,
      navigator: { userAgent: 'Android' },
      screen: {
        width: 390,
        height: 844,
        orientation: { type: 'landscape-secondary', angle: 270 },
      },
    },
    visualViewport: { width: 390, height: 844, scale: 1 },
  })
  const controller = anchorMobileViewport(root, env.fakeWin)

  expect(root.dataset.orientation).toBe('landscape')
  expect(root.dataset.notchSide).toBe('right')

  env.probeRect.width = 900
  env.probeRect.height = 500
  env.fakeWin.emit('resize')

  expect(root.style.width).toBe('844px')

  env.fakeVp.scale = 0.8
  env.fakeVp.width = 400
  env.fakeVp.height = 700
  env.fakeWin.emit('resize')

  env.fakeVp.scale = 1.5
  env.fakeWin.emit('resize')

  env.fakeVp.scale = 1
  env.probeRect.width = 0
  env.probeRect.height = 0
  env.fakeVp.width = 844
  env.fakeVp.height = 200
  env.fakeDoc.activeElement = {
    tagName: 'INPUT',
    getBoundingClientRect: () => ({ top: 150, bottom: 260 }),
  }
  env.fakeWin.emit('resize')

  expect(parseFloat(root.style.top)).toBeLessThan(0)

  env.fakeDoc.activeElement = null
  env.fakeWin.scrollY = 20
  env.fakeWin.emit('pageshow')
  env.flushRaf()
  vi.advanceTimersByTime(3000)
  env.flushRaf()

  env.fakeWin.emit('orientationchange')
  vi.advanceTimersByTime(3000)
  env.flushRaf()

  env.fakeDoc.hidden = true
  env.fakeWin.emit('visibilitychange')
  controller.dispose()

  expect(env.fakeWin.clearInterval).toHaveBeenCalledWith(42)
})

it('requests fullscreen on trusted play click and respects standalone/failure guards', async () => {
  const env = makeFakeWindow()

  enableFullscreenOnPlay(env.fakeWin)

  const playBtn = { disabled: false }
  const clickTarget = { closest: () => playBtn }

  env.fakeDoc.emit('click', { isTrusted: false, target: clickTarget })

  expect(env.fakeDoc.documentElement.requestFullscreen).not.toHaveBeenCalled()

  env.fakeDoc.emit('click', {
    isTrusted: true,
    target: { closest: () => null },
  })
  env.fakeDoc.documentElement.requestFullscreen.mockRejectedValueOnce(
    new Error('denied'),
  )
  env.fakeDoc.emit('click', { isTrusted: true, target: clickTarget })
  await Promise.resolve()
  env.fakeDoc.emit('click', { isTrusted: true, target: clickTarget })

  expect(env.fakeDoc.documentElement.requestFullscreen).toHaveBeenCalledTimes(2)

  const standaloneEnv = makeFakeWindow({
    window: {
      navigator: { standalone: true },
      matchMedia: () => ({ matches: false }),
    },
  })

  enableFullscreenOnPlay(standaloneEnv.fakeWin)

  const noFsEnv = makeFakeWindow({ document: { fullscreenEnabled: false } })

  enableFullscreenOnPlay(noFsEnv.fakeWin)
})

it('repairs a square visual viewport after a wake rotation and writes each size once', () => {
  const writes = []
  const style = new Proxy(
    {},
    {
      set(target, name, value) {
        writes.push(name)
        target[name] = value

        return true
      },
    },
  )
  const root = { style, dataset: {} }
  const env = makeFakeWindow({
    probeRect: { width: 430, height: 932 },
    document: { documentElement: { clientWidth: 932, clientHeight: 430 } },
    visualViewport: { width: 430, height: 430 },
    window: { orientation: 90, innerWidth: 932, innerHeight: 430 },
  })
  const controller = anchorMobileViewport(root, env.fakeWin)

  expect([root.style.width, root.style.height]).toEqual(['932px', '430px'])
  expect(root.dataset.orientation).toBe('landscape')

  const firstWrites = writes.length

  env.fakeWin.emit('resize')
  env.flushRaf()

  expect(writes).toHaveLength(firstWrites)

  controller.dispose()
})
