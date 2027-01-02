import { routeHostingEntry } from './hosting-entry-route.mts'
import { hostingImports, publishedDigests } from './hosting-entry-sources.mts'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'

import type {
  IncomingMessage,
  ServerResponse,
  OutgoingHttpHeaders,
} from 'node:http'
import type { Browser } from 'playwright-core'
import type {
  HostingBounds,
  HostingObservation,
} from './qualify-hosting-mobile.types.mts'
import type { ScreenViewport } from './qualify-screen-capture.types.mts'

const [input, output] = process.argv.slice(2)
if (input === undefined) {
  throw new Error('Missing input')
}

if (output === undefined) {
  throw new Error('Missing output')
}

const publication: unknown = JSON.parse(
  await readFile(resolve(output, 'publication.json'), 'utf8'),
)
if (typeof publication !== 'object' || publication === null) {
  throw new Error('Missing publication')
}

if (!('headSha' in publication) || typeof publication.headSha !== 'string') {
  throw new Error('Missing head')
}

const base = new URL('https://pikipiki.github.io/heroes3-goonks-and-magic/')
const entry = await readFile(resolve(input, 'index.html'))
const bootstrap = await readFile(resolve(input, 'hosting-bootstrap.mjs'))
const logoBytes = await readFile(resolve(input, 'dosvcmi.png'))

const digest: (bytes: Uint8Array) => string = (bytes) =>
  createHash('sha256').update(bytes).digest('hex')

const initial = 'Ouverture du royaume des Goonks…'
const pages = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 568, height: 280 },
  { width: 716, height: 279 },
]
const isolation = {
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-embedder-policy': 'require-corp',
  'cache-control': 'no-store',
}
const publishedCss = new Map<string, Buffer>()
const sourceDigests = await publishedDigests(input)
const modules = await hostingImports(input, sourceDigests)
assert.equal(digest(logoBytes), sourceDigests.get('dosvcmi.png'))

function withoutCacheVersion(bytes: Buffer): Buffer {
  return Buffer.from(bytes.toString().replaceAll(/\?v=[a-f\d]{16}(?=')/g, ''))
}

async function loadStyle(pathname: string): Promise<Buffer | undefined> {
  if (!publishedCss.has(pathname)) {
    const address = new URL(pathname.slice(1), base)
    if (typeof publication !== 'object' || publication === null) {
      throw new Error('Missing publication')
    }

    if (
      !('headSha' in publication) ||
      typeof publication.headSha !== 'string'
    ) {
      throw new Error('Missing revision')
    }

    address.searchParams.set('revision', publication.headSha)
    const response = await fetch(address, { redirect: 'error' })
    assert(response.ok, pathname)
    const bytes = Buffer.from(await response.arrayBuffer())
    assert.equal(
      digest(withoutCacheVersion(bytes)),
      sourceDigests.get(pathname.slice(1)),
      pathname,
    )
    publishedCss.set(pathname, bytes)
  }

  return publishedCss.get(pathname)
}

function send(
  response: ServerResponse,
  type: string,
  content: Buffer | string | undefined,
  headers: OutgoingHttpHeaders = {},
): void {
  response.writeHead(200, { ...isolation, ...headers, 'content-type': type })
  response.end(content)
}

async function serve(
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  if (request.url === undefined) {
    throw new Error('Missing URL')
  }

  const { pathname, searchParams } = new URL(request.url, 'http://127.0.0.1')
  if (pathname === '/index.html') {
    const headers = searchParams.has('first-paint-fixture')
      ? { 'content-security-policy': "script-src 'none'" }
      : {}

    return send(response, 'text/html; charset=utf-8', entry, headers)
  }

  if (pathname === '/hosting-bootstrap.mjs')
    return send(response, 'text/javascript; charset=utf-8', bootstrap)

  const imported = modules.get(pathname)
  if (imported) {
    return send(response, 'text/javascript; charset=utf-8', imported)
  }

  if (pathname === '/dosvcmi.png') return send(response, 'image/png', logoBytes)

  if (pathname === '/game.html') {
    return send(
      response,
      'text/html; charset=utf-8',
      '<!doctype html><title>Game handoff</title><h1>Game handoff</h1>',
    )
  }

  if (/^\/web\/[a-z\d/_-]+\.css$/i.test(pathname)) {
    return send(response, 'text/css; charset=utf-8', await loadStyle(pathname))
  }

  response.writeHead(404).end()
}

const server = createServer((request, response) => {
  serve(request, response).catch((error: Error) => {
    console.error(error.message)
    if (!response.headersSent) response.writeHead(502)

    response.end()
  })
})
await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
const boundAddress = server.address()
const origin = base.href.slice(0, -1)

function within(
  rect: HostingBounds | null,
  viewport: ScreenViewport,
): boolean | null {
  return (
    rect &&
    rect.width > 0 &&
    rect.height > 0 &&
    rect.x >= 0 &&
    rect.y >= 0 &&
    rect.x + rect.width <= viewport.width &&
    rect.y + rect.height <= viewport.height
  )
}

async function observe(
  browser: Browser,
  browserName: string,
  viewport: ScreenViewport,
): Promise<HostingObservation> {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const errors: string[] = []
  const key = `${browserName}-${viewport.width}x${viewport.height}`
  const capture = key + '.png'
  const routeSuffix = '?mobile=1#small-screen'
  try {
    await routeHostingEntry(page, base, boundAddress)
    await page.goto(
      origin + '/index.html?mobile=1&first-paint-fixture=1#small-screen',
      { waitUntil: 'domcontentloaded' },
    )
    const logo = page.getByRole('img', { name: 'Heroes Goonk', exact: true })
    const status = page.getByRole('status').filter({ hasText: initial })
    await expect(logo).toBeVisible()
    await expect(logo).toHaveJSProperty('complete', true)
    await expect(status).toHaveText(initial)
    await expect(status).toBeVisible()
    if (output === undefined) {
      throw new Error('Missing capture folder')
    }

    const screenshot = await page.screenshot({
      path: resolve(output, capture),
      animations: 'disabled',
      caret: 'hide',
    })
    const logoBounds = await logo.boundingBox()
    const statusBounds = await status.boundingBox()
    assert(within(logoBounds, viewport), key + ' logo')
    assert(within(statusBounds, viewport), key + ' status')
    if (logoBounds === null) {
      throw new Error('Missing logo')
    }

    if (statusBounds === null) {
      throw new Error('Missing status')
    }

    const landscape = viewport.width > viewport.height
    assert(
      landscape
        ? logoBounds.x + logoBounds.width <= statusBounds.x
        : logoBounds.y + logoBounds.height <= statusBounds.y,
      key + ' layout',
    )
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(origin + '/index.html' + routeSuffix, {
      waitUntil: 'commit',
    })
    await expect(page).toHaveURL(origin + '/game.html' + routeSuffix)
    await expect(
      page.getByRole('heading', { name: 'Game handoff', exact: true }),
    ).toBeVisible()
    assert.deepEqual(errors, [])

    return {
      browser: browserName,
      viewport,
      landscape,
      capture,
      sha256: digest(screenshot),
      logoBounds,
      statusBounds,
      handoff: true,
    }
  } finally {
    await page.close()
  }
}

const cases = []
try {
  for (const [browserName, driver] of Object.entries({ chromium, webkit })) {
    const browser = await driver.launch()
    try {
      for (const viewport of pages)
        cases.push(await observe(browser, browserName, viewport))
    } finally {
      await browser.close()
    }
  }

  assert.equal(cases.length, 8)
  assert(publishedCss.has('/web/ui/material-components.css'))
  const report = {
    publication,
    indexSha256: digest(entry),
    bootstrapSha256: digest(bootstrap),
    logoSha256: digest(logoBytes),
    stylesheetSha256: Object.fromEntries(
      [...publishedCss].sort().map(([path, bytes]) => [path, digest(bytes)]),
    ),
    cases,
  }
  await writeFile(
    resolve(output, 'report.json'),
    JSON.stringify(report, null, 2) + '\n',
  )
} finally {
  await new Promise<void>((done, reject) =>
    server.close((error) => (error ? reject(error) : done())),
  )
}
