import { vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'

function createCanvas2DContext(canvas) {
  return {
    canvas,
    save: vi.fn(),
    restore: vi.fn(),
    setTransform: vi.fn(),
    transform: vi.fn(),
    getTransform: () => ({ a: 1, d: 1 }),
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillText: vi.fn(),
    strokeText: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    rotate: vi.fn(),
    setLineDash: vi.fn(),
    measureText: vi.fn(() => ({ width: 20 })),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
  }
}

const observedElements = new Set()

export function setElementSize(element, width, height, top = 0, left = 0) {
  Object.defineProperty(element, 'clientWidth', {
    configurable: true,
    get: () => width,
  })
  Object.defineProperty(element, 'clientHeight', {
    configurable: true,
    get: () => height,
  })
  element.getBoundingClientRect = () => ({
    x: left,
    y: top,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
  })
  for (const observer of observedElements)
    if (observer.targets.has(element)) observer.callback([])
}

export function announceInstallNotice(text) {
  window.dispatchEvent(new CustomEvent('goonk-notice', { detail: text }))
}

export function setOverviewSize(width, height, top = 0, left = 0) {
  const canvas = HTMLCanvasElement.prototype
  const sized = document.createElement('div')
  setElementSize(sized, width, height, top, left)
  for (const name of ['clientWidth', 'clientHeight']) {
    const inherited = Object.getOwnPropertyDescriptor(Element.prototype, name)
    Object.defineProperty(canvas, name, {
      configurable: true,
      get() {
        return this.id === 'mobile-overview'
          ? sized[name]
          : inherited.get.call(this)
      },
    })
  }
  canvas.getBoundingClientRect = function getBoundingClientRect() {
    return this.id === 'mobile-overview'
      ? sized.getBoundingClientRect()
      : Element.prototype.getBoundingClientRect.call(this)
  }
}

function installBrowserGlobals(frames, resizeObservers) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request) => {
      const resource = String(request)
      if (/\/i18n-(?:dictionary|aliases)\.json$/u.test(resource)) {
        return Response.json({})
      }
      throw new TypeError(`Unexpected request in mobile test: ${resource}`)
    }),
  )
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    frames.push(callback)
    return frames.length
  })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query = '') => ({
      matches: String(query).includes('coarse'),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  )
  vi.stubGlobal(
    'ResizeObserver',
    class MockResizeObserver {
      constructor(callback) {
        this.callback = callback
        this.targets = new Set()
        resizeObservers.push(callback)
        observedElements.add(this)
      }

      observe(target) {
        this.targets.add(target)
      }

      disconnect() {
        observedElements.delete(this)
      }
    },
  )
  vi.stubGlobal('scrollTo', vi.fn())
}

function trackFixtureIntervals(owner) {
  const calls = vi.spyOn(owner, 'setInterval')

  return () => {
    for (const result of calls.mock.results) {
      if (result.type === 'return') owner.clearInterval(result.value)
    }

    calls.mockRestore()
  }
}

function trackMobileTimers() {
  if (vi.isFakeTimers()) return undefined

  const clearGlobalIntervals = trackFixtureIntervals(globalThis)
  const clearWindowIntervals =
    window.setInterval === globalThis.setInterval
      ? undefined
      : trackFixtureIntervals(window)

  return () => {
    clearWindowIntervals?.()
    clearGlobalIntervals()
  }
}

export function installMobileEnv({ language = 'fr' } = {}) {
  const clearMobileTimers = trackMobileTimers()
  localeSession.language = language
  const frames = []
  const resizeObservers = []
  installBrowserGlobals(frames, resizeObservers)

  const originalStyleIterator = CSSStyleDeclaration.prototype[Symbol.iterator]
  if (!originalStyleIterator) {
    CSSStyleDeclaration.prototype[Symbol.iterator] = function* iterateStyles() {
      for (let index = 0; index < this.length; index++) {
        yield this[index]
      }
    }
  }
  const originalDecode = HTMLImageElement.prototype.decode
  HTMLImageElement.prototype.decode = () => Promise.resolve()
  const originalGetContext = HTMLCanvasElement.prototype.getContext
  const canvasContexts = new WeakMap()
  HTMLCanvasElement.prototype.getContext = function getContext() {
    if (!canvasContexts.has(this))
      canvasContexts.set(this, createCanvas2DContext(this))
    return canvasContexts.get(this)
  }

  const canvas = document.createElement('canvas')
  canvas.id = 'canvas'
  canvas.width = 800
  canvas.height = 600
  document.body.append(canvas)

  const runtime = {
    _vcmiMobileEnable: vi.fn(),
    _vcmiMobileCommand: vi.fn(),
    _vcmiMobilePointer: vi.fn(),
    _vcmiMobilePan: vi.fn(),
  }
  window.Module = runtime
  window.goonkMobileActive = true
  window.goonkOnlineConfigured = true
  window.goonkHostedAlerts = true
  window.goonkAssetURLs = [
    { path: '/goonk/town.png', url: '/assets/goonk/town.png' },
    { path: '/sprites2x/pikeman.png', url: '/assets/sprites2x/pikeman.png' },
  ]
  window.goonkAssetsReady = Promise.resolve()

  return {
    runtime,
    canvas,
    resizeObservers,
    runFrame(timestamp = 16) {
      const queued = frames.splice(0, frames.length)
      for (const callback of queued) callback(timestamp)
    },
    restore() {
      clearMobileTimers?.()
      if (originalStyleIterator === undefined) {
        delete CSSStyleDeclaration.prototype[Symbol.iterator]
      } else {
        CSSStyleDeclaration.prototype[Symbol.iterator] = originalStyleIterator
      }
      HTMLCanvasElement.prototype.getContext = originalGetContext
      if (originalDecode === undefined) delete HTMLImageElement.prototype.decode
      else HTMLImageElement.prototype.decode = originalDecode
      delete window.Module
      delete window.goonkMobileActive
      delete window.goonkOnlineConfigured
      delete window.goonkHostedAlerts
      delete window.goonkAssetURLs
      delete window.goonkAssetsReady
      delete window.goonkMobileState
      delete window.goonkBattlePlanes
      delete window.goonkBattleSpriteBounds
    },
  }
}

export function sendState(detail, env) {
  const received = JSON.parse(JSON.stringify(detail))
  window.dispatchEvent(new CustomEvent('goonk-state', { detail: received }))
  if (env) {
    env.runFrame(16)
    env.runFrame(32)
    env.runFrame(48)
  }
}

export const sampleMapState = {
  mode: 'map',
  turn: true,
  heroId: 1,
  heroName: 'Catherine',
  hasPath: true,
  pathTurns: 2,
  turnRemainingMs: 125000,
  resources: [10, 5, 10, 2, 2, 2, 5000],
  heroes: [
    {
      index: 0,
      name: 'Catherine',
      movement: 1200,
      maxMovement: 1500,
      selected: true,
    },
    {
      index: 1,
      name: 'Orrin',
      movement: 800,
      maxMovement: 1500,
      selected: false,
    },
  ],
  towns: [
    { id: 11, index: 0, name: 'Steadwick' },
    { id: 12, index: 1, name: 'Brettonia' },
  ],
  exchangePartners: [
    { id: 2, name: 'Orrin' },
    { id: 3, name: 'Valeska' },
  ],
  mapOverview: {
    view: { x: 6, y: 6, w: 598, h: 550 },
    rect: { x: 610, y: 26, w: 144, h: 144 },
    viewport: { x: 24, y: 36, w: 48, h: 36 },
    width: 144,
    height: 144,
    level: 0,
  },
  armies: [
    {
      id: 1,
      name: 'Catherine',
      slots: [{ id: 1, name: 'Pikeman', count: 10, icon: 'pikeman.png' }],
    },
  ],
}
