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
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mjs'
import { launchForCapture } from './stable-capture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'
import {
  observeClassicFort,
  observeFamilies,
} from './qualify-town-recruitment-action.mjs'
import {
  classicFort,
  familyHall,
  recruitState,
} from './qualify-town-recruitment-states.mjs'

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const viewports = [
  { width: 320, height: 568 },
  { width: 1180, height: 820 },
]
const mimes = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
}
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')

function fixture(locale, state) {
  return `<!doctype html><html lang="${locale}">
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
  <link rel="stylesheet" href="/web/mobile-upgrade.css">
  <canvas id="canvas" width="800" height="600"></canvas>
  <script type="module">
    import { setLanguage } from '/web/i18n.mjs';
    setLanguage(${JSON.stringify(locale)});
    const publish = detail => dispatchEvent(new CustomEvent('goonk-state', {detail}));
    const report = (kind, args) => fetch('/recruitment-event', {
      method:'POST', body:JSON.stringify({kind, args}),
    }).then(response => response.json()).then(detail => {
      if (detail) publish(detail);
    });
    window.Module = {
      _vcmiOnlineRoomAction(){}, _vcmiMobileEnable(){},
      _vcmiMobilePointer(...args) { void report('pointer', args); },
      _vcmiMobileCommand(...args) { void report('command', args); },
    };
    const source = document.querySelector('#canvas').getContext('2d');
    source.fillStyle = 'rgb(32,99,123)';
    source.fillRect(20, 30, 386, 126);
    source.fillStyle = 'rgb(129,63,37)';
    source.fillRect(20, 160, 386, 126);
    window.addEventListener('goonk-mobile-mounted', () => publish(${JSON.stringify(state)}), {once:true});
    await import('/web/mobile.mjs');
  </script>`
}

async function install(page, source, locale, state, boundary) {
  const rejects = []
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
    if (request.pathname === '/recruitment-event') {
      const event = route.request().postDataJSON()
      boundary.events.push(event)
      if (event.kind === 'pointer' && event.args.join(',') === '213,223,1') {
        return route.fulfill({ json: recruitState(1) })
      }
      if (event.kind === 'command' && event.args[0] === 31) {
        return route.fulfill({ json: recruitState(event.args[1]) })
      }
      return route.fulfill({ json: null })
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

async function stableCapture(page) {
  await page.mouse.move(2, 2)
  let previous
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
  return previous
}

async function observe(browser, viewport, locale, source, state, runActions) {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const boundary = { events: [] }
  const navigations = []
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) navigations.push(frame.url())
  })
  try {
    const errors = await install(page, source, locale, state, boundary)
    const captures = await runActions(page, boundary, () => stableCapture(page))
    assert.deepEqual(errors, [])
    assert.deepEqual(navigations, [origin + '/fixture?mobile=1'])
    return captures
  } catch (error) {
    throw new Error(
      JSON.stringify({
        locale,
        viewport,
        events: boundary.events,
        snapshot: await page
          .getByRole('document')
          .ariaSnapshot()
          .catch(() => ''),
      }),
      { cause: error },
    )
  } finally {
    await page.close()
  }
}

const scenarios = [
  [classicFort, observeClassicFort],
  [familyHall, observeFamilies],
]
const evidence = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const [state, runActions] of scenarios) {
      for (const locale of ['fr', 'en'])
        for (const viewport of viewports) {
          const expected = await observe(
            browser,
            viewport,
            locale,
            reference,
            state,
            runActions,
          )
          const actual = await observe(
            browser,
            viewport,
            locale,
            workspace,
            state,
            runActions,
          )
          assert.deepEqual(Object.keys(expected), Object.keys(actual))
          for (const [stage, bytes] of Object.entries(actual)) {
            const key = `${stage}-${engine}-${locale}-${viewport.width}`
            await writeFile(
              join(output, `${key}-expected.png`),
              expected[stage],
            )
            await writeFile(join(output, `${key}-actual.png`), bytes)
            const { changedPixels } = compareStorybookPixels(
              expected[stage],
              bytes,
            )
            evidence.push({
              stage,
              engine,
              locale,
              viewport,
              changedPixels,
              expectedSha256: sha(expected[stage]),
              actualSha256: sha(bytes),
            })
          }
          await writeFile(
            join(output, 'comparison.json'),
            JSON.stringify(evidence, null, 2) + '\n',
          )
        }
    }
  } finally {
    await browser.close()
  }
}
assert.equal(evidence.length, 32)
assert.deepEqual(
  evidence.filter((row) => row.changedPixels !== 0),
  [],
)
