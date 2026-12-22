import { vi } from 'vitest'

const cleanup = []

export function releaseViews() {
  cleanup.splice(0).forEach((dispose) => dispose())
}

export const context = {
  setTransform: vi.fn(),
  clearRect: vi.fn(),
  drawImage: vi.fn(),
}

export function size(element, width, height) {
  Object.defineProperty(element, 'clientWidth', {
    configurable: true,
    value: width,
  })
  Object.defineProperty(element, 'clientHeight', {
    configurable: true,
    value: height,
  })
}

export function mountView(
  createBattleDualView,
  { mode = 'battle', view = 'whole', play = 700 } = {},
) {
  const root = document.createElement('div')
  const scene = document.createElement('canvas')
  root.append(scene)
  if (play !== null) {
    const playArea = document.createElement('div')
    playArea.className = 'mobile-play'
    size(playArea, 390, play)
    root.append(playArea)
  }
  document.body.append(root)
  size(root, 390, 844)
  const state = { mode, battleUnits: [{ x: 400, y: 307 }] }
  const onFocus = vi.fn()
  let currentView = view
  const dual = createBattleDualView({
    root,
    scene,
    getState: () => state,
    getView: () => currentView,
    onFocus,
  })
  cleanup.push(() => {
    state.mode = 'map'
    dual.sync()
  })
  const currentCanvas = () => root.querySelector('#battle-strategic-scene')
  let canvas
  return {
    root,
    scene,
    state,
    dual,
    get canvas() {
      canvas ??= currentCanvas()
      return canvas
    },
    get currentCanvas() {
      return currentCanvas()
    },
    onFocus,
    setView(next) {
      currentView = next
    },
  }
}

export function pointer(type, extra = {}) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  return Object.assign(event, {
    pointerId: 1,
    isPrimary: true,
    button: 0,
    clientX: 195,
    clientY: 135,
    ...extra,
  })
}

export function readyCanvas(view) {
  view.dual.sync()
  size(view.canvas, 390, 271)
  view.canvas.setPointerCapture = vi.fn()
  vi.spyOn(view.canvas, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: 390,
    height: 271,
    right: 390,
    bottom: 271,
  })
  view.dual.paint({ width: 800, height: 600 }, null, null, null)
}
