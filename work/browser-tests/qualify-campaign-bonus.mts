import { requireFixture } from './qualify-town-fixture.mts'
import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { extname, join, resolve, sep } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mts'
import { launchForCapture } from './stable-capture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'
import { observeBonus } from './qualify-campaign-bonus-action.mts'

import type { Browser, Page } from 'playwright-core'
import type {
  ScreenCaptures,
  ScreenViewport,
} from './qualify-screen-capture.types.mts'
import type { CampaignBonusRecorder } from './qualify-campaign-bonus-action.types.mts'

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
const before = {
  mode: 'campaign-scenario',
  campaignScenario: {
    name: 'Long Live the Queen',
    selected: 0,
    scenarioName: 'Homecoming',
    scenarioDescription: 'Defend the coast before advancing inland.',
    scenarios: [{ id: 0, name: 'Homecoming', available: true }],
    canStart: false,
    bonus: -1,
    difficulty: 1,
    bonuses: [
      { id: 0, description: '14 Pikemen' },
      { id: 1, description: '10 Wood' },
    ],
  },
}
const viewports = [
  { width: 320, height: 568 },
  { width: 1180, height: 820 },
]
const mimes: Record<string, string> = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
}

const sha = (bytes: Buffer): string =>
  createHash('sha256').update(bytes).digest('hex')

function fixture(locale: string, state: typeof before): string {
  return `<!doctype html><html lang="${locale}">
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
  <link rel="stylesheet" href="/web/mobile-upgrade.css">
  <canvas id="canvas" width="800" height="600"></canvas>
  <script type="module">
    import { setLanguage } from '/web/i18n.mjs';
    setLanguage(${JSON.stringify(locale)});
    const publish = detail => dispatchEvent(new CustomEvent('goonk-state', {detail}));
    window.Module = {
      _vcmiOnlineRoomAction(){}, _vcmiMobileEnable(){}, _vcmiMobilePointer(){},
      _vcmiMobileCommand(...args) {
        if (args[0] !== 66) return;
        return fetch('/campaign-bonus', {method:'POST', body:JSON.stringify(args)})
          .then(response => response.json()).then(publish);
      },
    };
    window.addEventListener('goonk-mobile-mounted', () => publish(${JSON.stringify(state)}), {once:true});
    await import('/web/mobile.mjs');
  </script>`
}

async function install(
  page: Page,
  source: string,
  locale: string,
  state: typeof before,
  boundary: CampaignBonusRecorder,
): Promise<string[]> {
  const rejects: string[] = []
  page.on('pageerror', (error) => rejects.push(error.message))
  await silenceTestAudio(page)
  await page.route('**/*', async (route) => {
    const request = new URL(route.request().url())
    if (request.origin !== origin) return route.abort()

    if (request.pathname === '/fixture')
      return route.fulfill({
        contentType: 'text/html',
        body: fixture(locale, state),
      })

    if (request.pathname === '/campaign-bonus') {
      const command = requireFixture(route.request().postDataJSON(), 'bonus')
      boundary.commands.push(command)
      const bonus = command[1]
      if (boundary.acknowledgements[bonus] === undefined) {
        throw new Error('Missing acknowledgement')
      }

      await boundary.acknowledgements[bonus].promise

      return route.fulfill({
        json: {
          ...state,
          campaignScenario: {
            ...state.campaignScenario,
            bonus,
            canStart: true,
          },
        },
      })
    }

    if (request.pathname === '/opfs-worker.js')
      return route.fulfill({
        contentType: 'text/javascript',
        body: 'export const opfsList=async()=>({}),opfsUnlink=async()=>{},opfsFlush=async()=>{};',
      })

    const file = resolve(source, '.' + decodeURIComponent(request.pathname))
    const mime = mimes[extname(file)]
    if (
      !mime ||
      !['web', 'mod'].some((folder) =>
        file.startsWith(resolve(source, folder) + sep),
      )
    )
      return route.abort()

    const servedFile = findBrowserModuleFile(
      source,
      decodeURIComponent(request.pathname.slice(1)),
    )

    return route.fulfill({ contentType: mime, path: servedFile })
  })
  await page.goto(origin + '/fixture?mobile=1')

  return rejects
}

async function stableCapture(page: Page): Promise<Buffer> {
  await page.mouse.move(2, 2)
  let previous: Buffer | undefined
  await expect
    .poll(async () => {
      const current = await page.screenshot({
        animations: 'disabled',
        caret: 'hide',
      })
      const stable = Boolean(previous?.equals(current))
      previous = current

      return stable
    })
    .toBe(true)
  if (previous === undefined) {
    throw new Error('Missing screenshot')
  }

  return previous
}

async function observe(
  browser: Browser,
  viewport: ScreenViewport,
  locale: string,
  source: string,
): Promise<ScreenCaptures> {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const boundary: CampaignBonusRecorder = {
    commands: [],
    acknowledgements: [
      Promise.withResolvers<void>(),
      Promise.withResolvers<void>(),
    ],
  }
  const navigations: string[] = []
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) navigations.push(frame.url())
  })
  try {
    const errors = await install(page, source, locale, before, boundary)
    const captures = await observeBonus(page, boundary, () =>
      stableCapture(page),
    )
    assert.deepEqual(errors, [])
    assert.deepEqual(navigations, [origin + '/fixture?mobile=1'])

    return captures
  } catch (error) {
    throw new Error(
      JSON.stringify({
        locale,
        viewport,
        commands: boundary.commands,
        snapshot: await page
          .getByRole('document')
          .ariaSnapshot()
          .catch(() => ''),
      }),
      { cause: error },
    )
  } finally {
    for (const acknowledgement of boundary.acknowledgements)
      acknowledgement.resolve()

    await page.close()
  }
}

const evidence = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of ['fr', 'en'])
      for (const viewport of viewports) {
        const expected = await observe(browser, viewport, locale, reference)
        const actual = await observe(browser, viewport, locale, workspace)
        assert.deepEqual(Object.keys(expected), Object.keys(actual))
        for (const [state, bytes] of Object.entries(actual)) {
          const key = `${state}-${engine}-${locale}-${viewport.width}`
          if (expected[state] === undefined) {
            throw new Error('Missing reference capture')
          }

          await writeFile(join(output, `${key}-expected.png`), expected[state])
          await writeFile(join(output, `${key}-actual.png`), bytes)
          const { changedPixels } = compareStorybookPixels(
            expected[state],
            bytes,
          )
          evidence.push({
            state,
            engine,
            locale,
            viewport,
            changedPixels,
            expectedSha256: sha(expected[state]),
            actualSha256: sha(bytes),
          })
        }

        await writeFile(
          join(output, 'comparison.json'),
          JSON.stringify(evidence, null, 2) + '\n',
        )
      }
  } finally {
    await browser.close()
  }
}

await writeFile(
  join(output, 'comparison.json'),
  JSON.stringify(evidence, null, 2) + '\n',
)
assert.equal(evidence.length, 24)
assert.deepEqual(
  evidence.filter((row) => row.changedPixels !== 0),
  [],
)
