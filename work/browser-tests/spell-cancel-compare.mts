import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mts'
import { battleInspectionScreenCases } from './battle-inspection-screen-cases.mts'
import { silenceTestAudio } from './silent-audio.mts'
import { launchForCapture } from './stable-capture.mts'
import type { Browser, Page } from 'playwright'

const [workspace, reference, output] = process.argv.slice(2)
if (workspace === undefined) {
  throw new Error('Missing workspace')
}

if (reference === undefined) {
  throw new Error('Missing reference')
}

if (output === undefined) {
  throw new Error('Missing output')
}

const origin = 'http://localhost'
const viewports = [
  { width: 320, height: 568 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const visualStages: Array<'targeting' | 'pending' | 'restored'> = [
  'targeting',
  'pending',
  'restored',
]
const inputEntry = battleInspectionScreenCases.find(
  ([screen]) => screen === 'battle-inspection-illegal-spell-target',
)
if (inputEntry === undefined) {
  throw new Error('Missing fixture entry')
}

const input = inputEntry[1]
if (input === undefined) {
  throw new Error('Missing fixture entry')
}

if (typeof input !== 'object') {
  throw new Error('Missing fixture entry')
}

const state = {
  ...input,
  turn: true,
  heroMana: 10,
  heroManaLimit: 20,
  heroId: 1,
  heroName: 'Sylvia',
  manualControl: true,
}
const fileTypes: Record<string, string> = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

const hash: (bytes: Uint8Array) => string = (bytes: Uint8Array) =>
  createHash('sha256').update(bytes).digest('hex')

function fixture(locale: string): string {
  const sheets = [
    'mobile',
    'battle-result',
    'game-menu',
    'h3-theme',
    'session-recovery',
    'mobile-upgrade',
  ]
    .map((name) => `<link rel="stylesheet" href="/web/${name}.css">`)
    .join('')

  return `<!doctype html><html lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    ${sheets}<canvas id="canvas" width="800" height="600"></canvas>
    <script>
      const baseline = ${JSON.stringify(state)}
      const receive = (next) => dispatchEvent(new CustomEvent('goonk-state', {detail:next}))
      addEventListener('goonk-mobile-mounted', () => receive(baseline), {once:true})
      window.Module = {
        _vcmiOnlineRoomAction(){}, _vcmiMobileEnable(){}, _vcmiMobilePointer(){},
        _vcmiMobileCommand(...args) {
          if (args[0] !== 14) return
          fetch('/engine/acknowledge',{method:'POST',body:JSON.stringify(args)})
            .then((response) => response.json())
            .then((ack) => {if (ack.accepted) receive({...baseline,spellTargeting:false,selectedSpell:''})})
        },
      }
    </script><script type="module">
      import {setLanguage} from '/web/i18n.mjs'
      setLanguage(${JSON.stringify(locale)})
      await import('/web/mobile.mjs')
    </script></html>`
}

interface RouteRequestLike {
  url(): string
  postDataJSON(): unknown[]
}
interface RouteFulfillOptionsLike {
  contentType?: string
  body?: string | Buffer
  json?: unknown
  status?: number
  path?: string
}
interface RouteLike {
  request(): RouteRequestLike
  fulfill(options: RouteFulfillOptionsLike): Promise<void>
}

async function setup(
  page: Page,
  source: string,
  locale: string,
): Promise<{
  acknowledge: (value: void) => void
  requests: unknown[][]
  errors: string[]
}> {
  await silenceTestAudio(page)
  const errors: string[] = []
  page.on('pageerror', (error: Error) => errors.push(error.message))
  const requests: unknown[][] = []
  let acknowledge: ((value: void) => void) | undefined
  const receipt = new Promise<void>((complete) => {
    acknowledge = complete
  })
  await page.route('**/*', async (route: RouteLike) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/fixture') {
      return route.fulfill({ contentType: 'text/html', body: fixture(locale) })
    }

    if (pathname === '/engine/acknowledge') {
      requests.push(route.request().postDataJSON())
      await receipt

      return route.fulfill({ json: { accepted: true } })
    }

    const mime = fileTypes[extname(pathname)]
    if (!pathname.startsWith('/web/') || !mime)
      return route.fulfill({ status: 404 })

    return route.fulfill({
      contentType: mime,
      path: findBrowserModuleFile(source, pathname.slice(1)),
    })
  })
  await page.goto(origin + '/fixture?mobile=1')
  if (acknowledge === undefined) {
    throw new Error('Missing acknowledge')
  }

  return { acknowledge, requests, errors }
}

async function stableCapture(page: Page): Promise<Buffer> {
  let retained: Buffer | undefined
  await expect
    .poll(async () => {
      const bytes = await page.screenshot({
        animations: 'disabled',
        caret: 'hide',
      })
      if (retained?.equals(bytes)) return true

      retained = bytes

      return false
    })
    .toBe(true)
  if (retained === undefined) {
    throw new Error('Missing retained capture')
  }

  return retained
}

async function capture(
  browser: Browser,
  source: string,
  viewport: { width: number; height: number },
  locale: string,
): Promise<{ targeting: Buffer; pending: Buffer; restored: Buffer }> {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const fixture = await setup(page, source, locale)
  try {
    const nav = page.getByRole('navigation', {
      name: /actions du jeu|game actions/i,
    })
    const cancel = nav.getByRole('button', {
      name: /^(?:cancel spell|annuler le sort)$/i,
    })
    const defend = nav.getByRole('button', { name: /defend|défendre/i })
    await expect(cancel).toBeEnabled()
    const targeting = await stableCapture(page)
    await cancel.tap()
    await expect.poll(() => fixture.requests.length).toBe(1)
    await expect(cancel).toBeDisabled()
    await expect(defend).toBeDisabled()
    const pending = await stableCapture(page)
    fixture.acknowledge()
    await expect(cancel).toHaveCount(0)
    await expect(defend).toBeEnabled()
    const restored = await stableCapture(page)
    assert.equal(fixture.requests.length, 1)
    if (fixture.requests[0] === undefined) {
      throw new Error('Missing request')
    }

    assert.deepEqual(fixture.requests[0].slice(0, 2), [14, 2])
    assert.deepEqual(fixture.errors, [])

    return { targeting, pending, restored }
  } catch (error) {
    throw new Error(
      JSON.stringify({
        source,
        viewport,
        locale,
        errors: fixture.errors,
        requests: fixture.requests,
      }),
      { cause: error },
    )
  } finally {
    fixture.acknowledge()
    await page.close()
  }
}

const evidence = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of ['fr', 'en']) {
      for (const viewport of viewports) {
        const previous = await capture(browser, reference, viewport, locale)
        const current = await capture(browser, workspace, viewport, locale)
        for (const stage of visualStages) {
          const key = `${engine}-${locale}-${viewport.width}-${stage}`
          await writeFile(join(output, key + '-expected.png'), previous[stage])
          await writeFile(join(output, key + '-actual.png'), current[stage])
          evidence.push({
            engine,
            locale,
            viewport,
            stage,
            changedPixels: compareStorybookPixels(
              previous[stage],
              current[stage],
            ).changedPixels,
            expectedSha256: hash(previous[stage]),
            actualSha256: hash(current[stage]),
          })
        }
      }
    }
  } finally {
    await browser.close()
  }
}

await writeFile(
  join(output, 'comparisons.json'),
  JSON.stringify(evidence, null, 2) + '\n',
)
assert.equal(evidence.length, 48)
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
