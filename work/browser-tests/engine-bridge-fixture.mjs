import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import { EventEmitter, once } from 'node:events'
import { existsSync } from 'node:fs'
import { setImmediate as nextTurn } from 'node:timers/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'
import { silenceTestAudio } from './silent-audio.mjs'

const responseLimit = 15000
const fixtureOrigin = 'http://127.0.0.1:8776'
const sources = path.resolve(import.meta.dirname, '../..')
const shippedStyles = [
  'mobile.css',
  'battle-result.css',
  'loading.css',
  'game-menu.css',
  'h3-theme.css',
  'session-recovery.css',
  'mobile-upgrade.css',
  'marketplace.css',
  'online-login.css',
  'online-lobby.css',
]
const shippedModules = ['mobile.mjs', 'game-menu.mjs']
const launchOptions = {
  chromium: process.env.CHROME_PATH,
  webkit: process.env.WEBKIT_PATH,
}

const driver = (modules) => `<script>
const report=kind=>(...args)=>{reportEngineCall(kind,args);};
window.Module={_vcmiMobileEnable(){},_vcmiMobileCommand:report('command'),_vcmiMobilePointer:report('pointer')};
</script><script type="module">
for(const source of ${JSON.stringify(modules)})await import(source);
const painted=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
for(;;){
 const message=await nextEngineMessage();
 if(message)window.dispatchEvent(new CustomEvent(message.name,{detail:message.detail}));
 await painted();
}
</script>`

export async function forEachBrowser(run) {
  const selected = process.env.GOONK_UI_ENGINE
  for (const [name, engine] of Object.entries({ chromium, webkit })) {
    if (selected && selected !== name) continue
    const browser = await engine.launch({
      headless: true,
      ...(launchOptions[name] ? { executablePath: launchOptions[name] } : {}),
    })
    try {
      await run({ name, browser })
    } finally {
      await browser.close()
    }
  }
}

export async function serveSources(page, overrides = {}) {
  await page.route('**/web/**', (route) => {
    const relative = new URL(route.request().url()).pathname.split('/web/')[1]
    const file =
      overrides[relative] ||
      findBrowserModuleFile(sources, 'web/' + decodeURIComponent(relative))
    return existsSync(file) ? route.fulfill({ path: file }) : route.abort()
  })
  await page.route('**/opfs-worker.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'export const opfsList=async()=>({}),opfsUnlink=async()=>{},opfsFlush=async()=>{};',
    }),
  )
}

export async function eventually(read, accept, message, limit = responseLimit) {
  const deadline = Date.now() + limit
  let value = await read()
  while (!accept(value) && Date.now() < deadline) {
    await nextTurn()
    value = await read()
  }
  assert(accept(value), `${message}: ${JSON.stringify(value)}`)
  return value
}

export function savedLanguage(value, origin = fixtureOrigin) {
  const localStorage = [{ name: 'heroes-goonk.language', value }]
  return { cookies: [], origins: [{ origin, localStorage }] }
}

export async function expectClass(locator, expected, message) {
  const names = (await locator.getAttribute('class')) ?? ''
  assert(names.split(/\s+/).includes(expected), message + ': ' + names)
}

export async function colourSpread(locator) {
  const { default: sharp } = await import('sharp')
  const { channels } = await sharp(await locator.screenshot()).stats()
  return Math.max(...channels.map((channel) => channel.stdev))
}

export function assertInside(box, frame, message) {
  const inside =
    box.x >= frame.x - 1 &&
    box.y >= frame.y - 1 &&
    box.x + box.width <= frame.x + frame.width + 1 &&
    box.y + box.height <= frame.y + frame.height + 1
  assert(inside, message + ': ' + JSON.stringify({ box, frame }))
}

export async function visibleBox(locator, message) {
  await locator.waitFor()
  const box = await locator.boundingBox()
  assert(box, message)
  return {
    ...box,
    right: box.x + box.width,
    bottom: box.y + box.height,
  }
}

export function boxesOverlap(first, second) {
  const width =
    Math.min(first.right, second.right) - Math.max(first.x, second.x)
  const height =
    Math.min(first.bottom, second.bottom) - Math.max(first.y, second.y)
  return width > 1 && height > 1
}

export async function elementReference(locator) {
  const tree = await locator.ariaSnapshot({ mode: 'ai' })
  const reference = tree.match(/^- [^\n]*\[ref=(e\d+)\]/)?.[1]
  assert(reference, 'The element has a stable reference: ' + tree)
  return reference
}

export async function containerBox(locator, content, levels = 1) {
  const tree = await locator.ariaSnapshot({ mode: 'ai', boxes: true })
  const lines = tree.split('\n')
  const depth = (line) => line.search(/\S/)
  let index = lines.findIndex((line) => content.test(line))
  assert(index >= 0, 'The container holds ' + content + ': ' + tree)
  for (let level = 0; level < levels; level += 1)
    index = lines.findLastIndex(
      (line, position) => position < index && depth(line) < depth(lines[index]),
    )
  const box = lines[index]?.match(/\[box=(-?\d+),(-?\d+),(\d+),(\d+)\]/)
  assert(box, 'The container has a box: ' + tree)
  const [left, top, width, height] = box.slice(1).map(Number)
  return { x: left, y: top, width, height }
}

export async function focusedElement(scope) {
  const tree = await scope.ariaSnapshot({ mode: 'ai' })
  const line = tree.split('\n').find((entry) => entry.includes('[active]'))
  return line?.trim().replace(/^- /, '') ?? ''
}

function createMessageChannel() {
  const waiting = []
  let deliver = null
  let delivered = null
  const flush = () => {
    if (!deliver || !waiting.length) return
    const entry = waiting.shift()
    delivered = entry.done
    deliver(entry.message)
    deliver = null
  }
  return {
    next: () => {
      delivered?.()
      delivered = null
      return new Promise((resolve) => {
        deliver = resolve
        flush()
      })
    },
    send: (message) =>
      new Promise((done) => {
        waiting.push({ message, done })
        flush()
      }),
  }
}

async function serveFixture(page, body) {
  await page.route('**/engine-bridge*', (route) =>
    route.fulfill({ contentType: 'text/html', body }),
  )
  await page.route('**/fixtures/*', (route) =>
    route.fulfill({
      path: path.join(
        import.meta.dirname,
        path.basename(new URL(route.request().url()).pathname),
      ),
    }),
  )
}

export async function openEngineBridge(
  page,
  {
    styles = shippedStyles,
    modules = shippedModules.map((name) => '/web/' + name),
    markup = '',
    eventName = 'goonk-state',
    overrides = {},
    publishedOrigin = '',
  } = {},
) {
  const errors = []
  const calls = []
  const received = new EventEmitter()
  const channel = createMessageChannel()
  let state = {}
  page.on('pageerror', (error) => errors.push(error.message))
  await silenceTestAudio(page)
  if (!publishedOrigin) await serveSources(page, overrides)
  await page.exposeFunction('nextEngineMessage', channel.next)
  await page.exposeFunction('reportEngineCall', (kind, args) => {
    calls.push({ kind, args })
    received.emit('call')
  })
  const links = styles.map(
    (name) => `<link rel="stylesheet" href="/web/${name}">`,
  )
  const body = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${links.join('')}${markup}<canvas id="canvas" width="800" height="600"></canvas>${driver(modules)}`
  await serveFixture(page, body)
  const settle = () => channel.send(null)
  const emit = (name, detail) => channel.send({ name, detail })
  const recorded = (kind, code) =>
    calls
      .filter((call) => call.kind === kind)
      .map((call) => call.args)
      .filter((args) => code === undefined || args[0] === code)
  const replace = (next) => {
    state = structuredClone(next)
    return emit(eventName, state)
  }
  const bridge = {
    errors,
    settle,
    emit,
    recorded,
    replace,
    patch: (change) => replace({ ...state, ...change }),
    commands: (code) => recorded('command', code),
    pointers: () => recorded('pointer'),
    clear: async () => {
      await settle()
      calls.length = 0
    },
    lastCommand: async (expected) => {
      const matches = () =>
        JSON.stringify(
          recorded('command').at(-1)?.slice(0, expected.length),
        ) === JSON.stringify(expected)
      const signal = AbortSignal.timeout(responseLimit)
      while (!matches())
        await once(received, 'call', { signal }).catch(() =>
          assert.deepEqual(
            recorded('command').at(-1)?.slice(0, expected.length),
            expected,
          ),
        )
      await settle()
      assert(matches(), 'The command stays the last one: ' + expected)
    },
  }
  await page.goto(
    (publishedOrigin || fixtureOrigin) + '/engine-bridge?mobile=1',
  )
  await settle()
  return bridge
}
