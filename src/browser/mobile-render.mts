import { resizeCanvas } from './engine/engine-gate.mjs'
interface MobileWindow {
  readonly location: { readonly search: string }
  readonly navigator?: {
    readonly userAgent?: string
    readonly userAgentData?: { readonly mobile?: boolean }
  }
  readonly matchMedia: (query: string) => { readonly matches: boolean }
  goonkMobileActive?: boolean | undefined
}

interface SizerOptions {
  readonly clock?: () => number
  readonly settleMs?: number
  readonly maxPixels?: number
}

interface SurfaceSize {
  readonly width: number
  readonly height: number
  readonly since: number
}

type Surface = Pick<HTMLCanvasElement, 'width' | 'height'>

const narrowOrTouch = '(max-width: 960px), (pointer: coarse)'
const configured = new WeakSet<HTMLCanvasElement>()

export function isMobileLayout(win: MobileWindow = window) {
  const choice = new URLSearchParams(win.location.search).get('mobile')
  const mobileDevice =
    win.navigator?.userAgentData?.mobile ||
    /Android/i.test(win.navigator?.userAgent || '')

  return (win.goonkMobileActive ??=
    choice === '1' ||
    (choice !== '0' && (mobileDevice || win.matchMedia(narrowOrTouch).matches)))
}

function redrawEngine() {
  try {
    resizeCanvas()
  } catch {
    return
  }
}

export function configureMobileSource(
  canvas: HTMLCanvasElement | null | undefined,
  mobile?: boolean,
) {
  const enabled =
    mobile === undefined && typeof window !== 'undefined'
      ? isMobileLayout()
      : mobile
  if (!enabled || !canvas || configured.has(canvas)) return

  const getContext = canvas.getContext.bind(canvas)
  Object.assign(canvas, {
    getContext: (type: string, options?: object) =>
      getContext(
        type,
        /^(webgl2?|experimental-webgl)$/.test(type)
          ? { ...options, preserveDrawingBuffer: true }
          : options,
      ),
  })
  if (typeof canvas.addEventListener === 'function') {
    canvas.addEventListener(
      'webglcontextlost',
      (event) => event.preventDefault(),
      false,
    )
    canvas.addEventListener('webglcontextrestored', redrawEngine, false)
  }

  configured.add(canvas)
}

export function createCanvasSizer({
  clock = () => performance.now(),
  settleMs = 120,
  maxPixels = 2000000,
}: SizerOptions = {}) {
  const sizes = new WeakMap<Surface, SurfaceSize>()

  return {
    fit(canvas: Surface, cssWidth: number, cssHeight: number, ratio = 1) {
      const density = Math.min(
        ratio,
        2,
        Math.sqrt(maxPixels / (cssWidth * cssHeight)),
      )
      const width = Math.max(1, Math.round(cssWidth * density))
      const height = Math.max(1, Math.round(cssHeight * density))
      const now = clock()
      let size = sizes.get(canvas)
      const fresh = !size || !canvas.width || !canvas.height
      if (!size || size.width !== width || size.height !== height) {
        size = { width, height, since: now }
        sizes.set(canvas, size)
      }

      if (fresh || now - size.since >= settleMs) {
        if (canvas.width !== width) canvas.width = width

        if (canvas.height !== height) canvas.height = height
      }

      return { x: canvas.width / cssWidth, y: canvas.height / cssHeight }
    },
    release(canvas: Surface) {
      sizes.delete(canvas)
      if (canvas.width) canvas.width = 0

      if (canvas.height) canvas.height = 0
    },
  }
}
