import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { chromium, webkit } from 'playwright-core'
import sharp from 'sharp'
import { silenceTestAudio } from './silent-audio.mjs'

const repository = fileURLToPath(new URL('../..', import.meta.url))
const origin = 'http://simulated-engine.test'
const linkAddress = 'ws://simulated-engine.test/link'
const longestWait = 15_000

const linkScript = (watched) => `
const link = new WebSocket('${linkAddress}')
const opened = new Promise((resolve) => link.addEventListener('open', resolve))
const report = async (message) => {
  await opened
  link.send(JSON.stringify(message))
}
window.Module = {
  _vcmiMobileEnable() {},
  _vcmiMobileCommand(...values) { report({ call: ['command', ...values] }) },
  _vcmiMobilePointer(...values) { report({ call: ['pointer', ...values] }) },
}
let replaced = []
const watched = ${JSON.stringify(watched)}
if (watched) new MutationObserver((changes) => {
  for (const { target, removedNodes } of changes) for (const node of removedNodes) {
    const lost = node instanceof Element
      ? !node.isConnected && (node.matches(watched) || node.querySelector(watched))
      : target.matches?.(watched)
    if (lost) replaced.push(node.ariaLabel || node.textContent || node.nodeName)
  }
}).observe(document, { childList: true, subtree: true })
const painted = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
link.addEventListener('message', async ({ data }) => {
  const { snapshot, state } = JSON.parse(data)
  if (state) dispatchEvent(new CustomEvent('goonk-state', { detail: state }))
  await painted()
  report({ snapshot, replaced })
  replaced = []
})
`

const fixturePage = ({ watched, scene }) => `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/web/mobile.css">
<link rel="stylesheet" href="/web/game-menu.css">
<link rel="stylesheet" href="/web/h3-theme.css">
<link rel="stylesheet" href="/web/mobile-upgrade.css">
<canvas id="canvas" width="800" height="600"></canvas>
<script>${linkScript(watched)}${scene}</script>
<script type="module" src="/web/mobile.mjs"></script>
<script type="module" src="/web/game-menu.mjs"></script>`

async function serveFixture(page, options) {
  await page.route(`${origin}/**`, (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/fixture')
      return route.fulfill({
        contentType: 'text/html',
        body: fixturePage(options),
      })
    if (pathname === '/opfs-worker.js' || pathname === '/web/opfs-worker.js')
      return route.fulfill({
        contentType: 'text/javascript',
        body: 'export const opfsList=async()=>({}),opfsUnlink=async()=>{},opfsFlush=async()=>{}',
      })
    const file = findBrowserModuleFile(repository, pathname.slice(1))
    return pathname.startsWith('/web/') && existsSync(file)
      ? route.fulfill({ path: file })
      : route.fulfill({ status: 404 })
  })
}

function connect(page) {
  const arrivals = new EventEmitter()
  const calls = []
  const snapshots = new Map()
  let link
  const ready = page.routeWebSocket(linkAddress, (socket) => {
    link = socket
    socket.onMessage((data) => {
      const message = JSON.parse(data)
      if (message.call) calls.push(message.call)
      else snapshots.set(message.snapshot, message.replaced)
      arrivals.emit('message')
    })
  })
  const until = async (reached, missing) => {
    const signal = AbortSignal.timeout(longestWait)
    while (!reached())
      await once(arrivals, 'message', { signal }).catch(() => {
        throw new Error(missing())
      })
  }
  return { calls, snapshots, ready, until, post: (data) => link.send(data) }
}

function engineControls(link) {
  let state = {}
  let sent = 0
  let checked = 0
  const deliver = async (next) => {
    const snapshot = ++sent
    link.post(JSON.stringify({ snapshot, state: next }))
    await link.until(
      () => link.snapshots.has(snapshot),
      () => `Snapshot ${snapshot} was never drawn`,
    )
    return link.snapshots.get(snapshot)
  }
  return {
    send: (patch = {}) => deliver((state = { ...state, ...patch })),
    settle: () => deliver(null),
    async expectCall(expected, action) {
      const number = checked + 1
      await action()
      await link.until(
        () => link.calls.length >= number,
        () => `Call ${number} never arrived: ${JSON.stringify(expected)}`,
      )
      assert.deepEqual(link.calls[checked], expected, `Call ${number}`)
      checked = number
    },
    async expectSilence(reason) {
      await deliver(null)
      assert.deepEqual(link.calls.slice(checked), [], reason)
    },
    total: () => checked,
  }
}

export async function openSimulatedEngine(kind, options = {}) {
  const { language = 'en', viewport, watched = '', scene = '' } = options
  const browser = await { chromium, webkit }[kind].launch({ headless: true })
  const context = await browser.newContext({
    viewport,
    hasTouch: true,
    serviceWorkers: 'block',
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(
    (chosen) => localStorage.setItem('heroes-goonk.language', chosen),
    language,
  )
  await silenceTestAudio(page)
  await serveFixture(page, { watched, scene })
  const link = connect(page)
  await link.ready
  await page.goto(`${origin}/fixture?mobile=1`)
  await page.getByRole('region', { name: /Heroes Goonk/u }).waitFor()
  const engine = engineControls(link)
  return {
    ...engine,
    kind,
    page,
    close: () => browser.close(),
    async finish() {
      await engine.expectSilence('Unexpected calls at the end of the journey')
      assert.deepEqual(errors, [], 'No error in the page')
      await browser.close()
    },
  }
}

export async function pixels(target, options = {}) {
  const { data, info } = await sharp(await target.screenshot(options))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const colourAt = (column, row) => {
    const start = (row * info.width + column) * 3
    return [data[start], data[start + 1], data[start + 2]]
  }
  return { width: info.width, height: info.height, colourAt }
}

export async function steady(engine, read) {
  let previous
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await engine.settle()
    const current = await read()
    if (attempt && isDeepStrictEqual(previous, current)) return current
    previous = current
  }
  throw new Error(`The screen never settled: ${JSON.stringify(previous)}`)
}

export const right = (box) => box.x + box.width
export const bottom = (box) => box.y + box.height
export const union = (boxes) => {
  const left = Math.min(...boxes.map((box) => box.x))
  const top = Math.min(...boxes.map((box) => box.y))
  return {
    x: left,
    y: top,
    width: Math.max(...boxes.map(right)) - left,
    height: Math.max(...boxes.map(bottom)) - top,
  }
}
export function assertSameBox(actual, expected, label) {
  for (const side of ['x', 'y', 'width', 'height'])
    assert(
      Math.abs(actual[side] - expected[side]) <= 1,
      `${label}: ${side} moved ${JSON.stringify({ expected, actual })}`,
    )
}
