import { userEvent } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import { useCreatureOverview } from '../../web/ui/creature-overview.mjs'
import { createNativeViewport } from '../../web/ui/native-viewport.mjs'
import { createScrollAnchor } from '../../web/ui/scroll-anchor.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { moveTouches, turnWheel } from './browser-signal-fixtures.mjs'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

it('adapts creature overview layout across modes, orientations and upgrade sections', () => {
  let resizeCallback = null
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback) {
        resizeCallback = callback
      }
      observe() {}
      disconnect() {}
    },
  )

  const app = document.createElement('div')
  app.id = 'mobile-app'
  const panel = document.createElement('section')
  const header = document.createElement('header')
  header.className = 'creature-view-head'
  const narrative = document.createElement('div')
  narrative.className = 'creature-narrative'
  const description = document.createElement('p')
  description.className = 'creature-description'
  const price = document.createElement('div')
  price.className = 'featured-price'
  narrative.append(description, price)
  panel.append(header, narrative)
  app.append(panel)
  document.body.append(app)

  Object.defineProperty(app, 'clientWidth', { configurable: true, value: 844 })
  Object.defineProperty(app, 'clientHeight', { configurable: true, value: 390 })
  useCreatureOverview(panel, { mode: 'recruit' })
  expect(panel.dataset.uiCreatureOverview).toBe('purchase')
  useCreatureOverview(panel, { mode: 'other' })
  expect(panel.dataset.uiCreatureOverview).toBeUndefined()

  useCreatureOverview(panel, { mode: 'creature' })
  expect(description.parentElement).toBe(panel)
  expect(price.parentElement).toBe(panel)
  resizeCallback?.()

  const upgrades = document.createElement('div')
  upgrades.className = 'creature-upgrades'
  panel.append(upgrades)
  useCreatureOverview(panel, { mode: 'creature' })
  expect(description.parentElement).toBe(header)
  expect(price.parentElement).toBe(header)
  useCreatureOverview(panel, { mode: 'creature' })

  Object.defineProperty(app, 'clientWidth', { configurable: true, value: 390 })
  Object.defineProperty(app, 'clientHeight', { configurable: true, value: 844 })
  useCreatureOverview(panel, { mode: 'creature' })
  useCreatureOverview(panel, { mode: 'creature' })
  expect(description.parentElement).toBe(narrative)
  expect(price.parentElement).toBe(narrative)
  useCreatureOverview(panel, { mode: 'recruit' })
  resizeCallback?.()

  const barePanel = document.createElement('section')
  useCreatureOverview(barePanel, { mode: 'creature' })
  const bareNarrative = document.createElement('div')
  bareNarrative.className = 'creature-narrative'
  barePanel.append(bareNarrative)
  useCreatureOverview(barePanel, { mode: 'creature' })
})

it('mounts, re-mounts and restores native viewport nodes cleanly', () => {
  const origin = document.createElement('div')
  const nativeCanvas = document.createElement('canvas')
  origin.append(nativeCanvas)
  const hostA = document.createElement('div')
  const hostB = document.createElement('div')
  document.body.append(origin, hostA, hostB)

  const viewport = createNativeViewport(nativeCanvas, { className: 'vp one' })
  expect(viewport.element).toBeUndefined()
  viewport.restore()
  viewport.mount(null)
  viewport.mount(hostA)
  expect(viewport.element.classList.contains('vp')).toBe(true)
  expect(nativeCanvas.parentNode).toBe(viewport.element)

  viewport.mount(hostA)
  viewport.element.remove()
  viewport.mount(hostB)
  expect(hostB.contains(nativeCanvas)).toBe(true)

  viewport.restore()
  expect(nativeCanvas.parentNode).toBe(origin)
  expect(viewport.element).toBeUndefined()

  const nullViewport = createNativeViewport(null)
  nullViewport.mount(hostA)
  expect(nullViewport.element).toBeUndefined()
})

function tallScroller() {
  const scroller = document.createElement('div')
  scroller.style.overflowY = 'auto'
  Object.defineProperty(scroller, 'scrollHeight', {
    configurable: true,
    value: 500,
  })
  Object.defineProperty(scroller, 'clientHeight', {
    configurable: true,
    value: 200,
  })
  Object.defineProperty(scroller, 'scrollWidth', {
    configurable: true,
    value: 300,
  })
  return scroller
}

it('captures, restores and cancels scroll anchors on pointer, touch, wheel and keyboard input', async () => {
  const frames = []
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    frames.push(callback)
    return frames.length
  })

  const scroller = tallScroller()
  scroller.scrollTop = 120
  scroller.scrollLeft = 10

  const root = document.createElement('form')
  const radio = document.createElement('input')
  radio.type = 'radio'
  root.append(radio)
  scroller.append(root)
  document.body.append(scroller)

  const settle = () => {
    while (frames.length) frames.shift()()
    return scroller.scrollTop
  }
  const anchor = createScrollAnchor(root)
  anchor.restore()
  anchor.begin()
  anchor.begin()
  scroller.scrollTop = 0
  anchor.restore()
  expect(scroller.scrollTop).toBe(120)
  expect(settle()).toBe(120)

  const drift = (position) => {
    scroller.scrollTop = position
    anchor.restore()
    return scroller.scrollTop
  }
  const user = userEvent.setup()
  root.addEventListener('submit', (event) => event.preventDefault())
  radio.focus()
  await user.keyboard('{ArrowDown}')
  scroller.scrollTop = 0
  await user.keyboard('{Enter}')
  expect(drift(0)).toBe(120)
  const hand = (keys, coords) =>
    user.pointer({
      keys,
      target: root,
      coords: { clientX: coords, clientY: coords },
    })
  await hand('[TouchA>]', 10)
  await user.pointer({
    pointerName: 'TouchA',
    target: root,
    coords: { clientX: 12, clientY: 12 },
  })
  expect(drift(0)).toBe(120)
  for (const [touches, position] of [
    [[], 120],
    [[{ clientX: 50, clientY: 50 }], 40],
  ]) {
    moveTouches(root, touches)
    expect(drift(40)).toBe(position)
  }
  expect(settle()).toBe(40)

  anchor.begin()
  turnWheel(root)
  expect(drift(60)).toBe(60)

  anchor.begin()
  Object.defineProperty(scroller, 'scrollHeight', {
    configurable: true,
    value: 600,
  })
  expect(drift(10)).toBe(10)
  root.remove()
  while (frames.length) frames.shift()()
})

it('renders and disposes radar charts lazily via ResizeObserver', async () => {
  let resizeCallback = null
  const disconnected = vi.fn()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback) {
        resizeCallback = callback
      }
      observe() {}
      disconnect() {
        disconnected()
      }
    },
  )
  const renderRadar = vi.fn()
  const disposeRadar = vi.fn()
  vi.resetModules()
  vi.doMock('../../web/ui/radar-runtime.mjs', () => ({
    renderRadar,
    disposeRadar,
  }))
  const { useRadarChart } = await import('../../web/ui/radar-chart.mjs')

  const host = document.createElement('div')
  document.body.append(host)
  const disposeZero = useRadarChart(host, { metrics: [] })
  expect(renderRadar).not.toHaveBeenCalled()
  disposeZero()

  Object.defineProperty(host, 'clientWidth', { configurable: true, value: 320 })
  Object.defineProperty(host, 'clientHeight', {
    configurable: true,
    value: 240,
  })
  const disposeA = useRadarChart(host, { metrics: [{ name: 'A' }] })
  useRadarChart(host, { metrics: [{ name: 'B' }] })
  resizeCallback?.()
  await vi.waitFor(() => expect(renderRadar).toHaveBeenCalledTimes(2))

  disposeA()
  await vi.waitFor(() => expect(disposeRadar).toHaveBeenCalledWith(host))
  expect(disconnected).toHaveBeenCalled()
  vi.doUnmock('../../web/ui/radar-runtime.mjs')
})
