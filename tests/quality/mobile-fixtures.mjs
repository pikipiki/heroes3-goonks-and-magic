import { vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'

function createCanvas2DContext(canvas) {
  return {
    canvas,
    save: vi.fn(),
    restore: vi.fn(),
    setTransform: vi.fn(),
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
}

function installBrowserGlobals(frames, resizeObservers) {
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
        resizeObservers.push(callback)
      }

      observe() {}

      disconnect() {}
    },
  )
  vi.stubGlobal('scrollTo', vi.fn())
}

export function installMobileEnv({ language = 'fr' } = {}) {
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
  window.dispatchEvent(new CustomEvent('goonk-state', { detail }))
  if (env) {
    env.runFrame(16)
    env.runFrame(32)
    env.runFrame(48)
  }
}
