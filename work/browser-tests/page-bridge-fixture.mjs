import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { setImmediate as nextTurn } from 'node:timers/promises'
import { chromium, webkit } from 'playwright-core'
import { silenceTestAudio } from './silent-audio.mjs'

const responseLimit = 15000
const pageOrigin = 'http://127.0.0.1:8779'
const sources = path.resolve(import.meta.dirname, '../../web')
const gameStyles = [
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
const gameModules = ['/web/mobile.mjs', '/web/game-menu.mjs']
const launchPaths = {
  chromium: process.env.CHROME_PATH,
  webkit: process.env.WEBKIT_PATH,
}

const bridgeScript = (modules) => `<script>
const report=kind=>(...args)=>{reportPageCall(kind,args);};
window.Module={_vcmiMobileEnable(){},_vcmiMobileCommand:report('command'),_vcmiMobilePointer:report('pointer')};
</script><script type="module">
for(const source of ${JSON.stringify(modules)})await import(source);
const painted=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
for(;;){
 const message=await nextPageState();
 if(message)window.dispatchEvent(new CustomEvent(message.name,{detail:message.detail}));
 await painted();
}
</script>`

export async function inEachBrowser(run) {
  const selected = process.env.GOONK_UI_ENGINE
  for (const [name, engine] of Object.entries({ chromium, webkit })) {
    if (selected && selected !== name) continue
    const browser = await engine.launch({
      headless: true,
      ...(launchPaths[name] ? { executablePath: launchPaths[name] } : {}),
    })
    try {
      await run({ name, browser })
    } finally {
      await browser.close()
    }
  }
}

export function playerLanguage(value, origin = pageOrigin) {
  const localStorage = [{ name: 'heroes-goonk.language', value }]
  return { cookies: [], origins: [{ origin, localStorage }] }
}

export async function untilAccepted(
  read,
  accept,
  message,
  limit = responseLimit,
) {
  const deadline = Date.now() + limit
  let value = await read()
  while (!accept(value) && Date.now() < deadline) {
    await nextTurn()
    value = await read()
  }
  assert(accept(value), `${message}: ${JSON.stringify(value)}`)
  return value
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

export async function activeElement(locator) {
  const tree = await locator.ariaSnapshot({ mode: 'ai' })
  const line = tree.split('\n').find((entry) => entry.includes('[active]'))
  return line?.trim() ?? ''
}

function createMessageQueue() {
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

async function serveGameSources(page, overrides) {
  await page.route('**/web/**', (route) => {
    const relative = new URL(route.request().url()).pathname.split('/web/')[1]
    const file =
      overrides[relative] || path.join(sources, decodeURIComponent(relative))
    return existsSync(file) ? route.fulfill({ path: file }) : route.abort()
  })
  await page.route('**/opfs-worker.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'export const opfsList=async()=>({}),opfsUnlink=async()=>{},opfsFlush=async()=>{};',
    }),
  )
}

export async function openPageBridge(
  page,
  {
    styles = gameStyles,
    modules = gameModules,
    markup = '',
    overrides = {},
    publishedOrigin = '',
  } = {},
) {
  const errors = []
  const calls = []
  const received = new EventEmitter()
  const queue = createMessageQueue()
  page.on('pageerror', (error) => errors.push(error.message))
  await silenceTestAudio(page)
  if (!publishedOrigin) await serveGameSources(page, overrides)
  await page.exposeFunction('nextPageState', queue.next)
  await page.exposeFunction('reportPageCall', (kind, args) => {
    calls.push({ kind, args })
    received.emit('call')
  })
  const links = styles
    .map((name) => `<link rel="stylesheet" href="/web/${name}">`)
    .join('')
  await page.route('**/page-bridge*', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${links}${markup}<canvas id="canvas" width="800" height="600"></canvas>${bridgeScript(modules)}`,
    }),
  )
  await page.goto((publishedOrigin || pageOrigin) + '/page-bridge?mobile=1')
  const settle = () => queue.send(null)
  await settle()
  const reported = (kind) =>
    calls.filter((call) => call.kind === kind).map(({ args }) => args)
  return {
    errors,
    received,
    settle,
    reported,
    emit: (name, detail) => queue.send({ name, detail }),
    state: (detail) => queue.send({ name: 'goonk-state', detail }),
    commands: (code) =>
      reported('command').filter(
        ([command]) => code === undefined || command === code,
      ),
  }
}
