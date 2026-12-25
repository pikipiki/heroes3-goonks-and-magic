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

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const pikemen = { id: 1, name: 'Pikeman', count: 6 }
const hero = (identifier, name, count, portraitX) => ({
  id: identifier,
  name,
  owned: true,
  portrait: { x: portraitX, y: 120, w: 70, h: 85 },
  army: { needsLastStack: true, slots: [{ ...pikemen, count }] },
  slots: [],
})
const map = {
  mode: 'map',
  turn: true,
  day: 8,
  sessionState: 6,
  heroName: 'Sylvia',
  movement: 1500,
  exchangePartners: [{ id: 24, name: 'Orrin' }],
}
const exchange = {
  ...map,
  mode: 'hero-exchange',
  heroExchange: {
    heroes: [hero(21, 'Sylvia', 6, 50), hero(24, 'Orrin', 2, 150)],
  },
}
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
    window.Module = {
      _vcmiOnlineRoomAction(){}, _vcmiMobileEnable(){}, _vcmiMobilePointer(){},
      _vcmiMobileCommand(...args) {
        if (![91, 93].includes(args[0])) return;
        return fetch('/exchange', {method:'POST', body:JSON.stringify(args)})
          .then(response => response.json()).then(publish);
      },
    };
    const source = document.querySelector('#canvas').getContext('2d');
    source.fillStyle = '#584227';
    source.fillRect(0, 0, 800, 600);
    source.fillStyle = '#23637b';
    source.fillRect(50, 120, 70, 85);
    source.fillStyle = '#813f25';
    source.fillRect(150, 120, 70, 85);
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
    if (request.pathname === '/exchange') {
      const command = route.request().postDataJSON()
      boundary.commands.push(command)
      return route.fulfill({ json: command[0] === 93 ? map : exchange })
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

async function closeAndReopen(page, boundary) {
  const panel = page.getByRole('dialog', {
    name: /^(Hero exchange|Échange entre héros)$/,
  })
  const close = panel.getByRole('button', { name: /^(Close|Fermer)$/ })
  await expect(close).toBeEnabled()
  const opened = await stableCapture(page)
  await close.press('Enter')
  await expect.poll(() => boundary.commands).toEqual([[93, 0, 0, 0, 0, 0]])
  await expect(panel).toBeHidden()

  const direct = page.getByRole('button', { name: /^(Exchange|Échanger)$/ })
  const more = page.getByRole('button', {
    name: /^(More actions|Autres actions)$/,
  })
  const menuItem = page.getByRole('menuitem', { name: /^(Exchange|Échanger)$/ })
  await expect(direct.or(more)).not.toHaveCount(0)
  const closed = await stableCapture(page)
  if (await direct.isVisible()) await direct.press('Enter')
  else {
    await more.press('Enter')
    await menuItem.press('Enter')
  }
  await expect
    .poll(() => boundary.commands)
    .toEqual([
      [93, 0, 0, 0, 0, 0],
      [91, 24, 0, 0, 0, 0],
    ])
  await expect(close).toBeEnabled()
  await expect(
    panel.getByRole('heading', { name: 'Sylvia', exact: true }),
  ).toBeVisible()
  return { opened, closed, reopened: await stableCapture(page) }
}

async function observe(browser, viewport, locale, source) {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const boundary = { commands: [] }
  const navigations = []
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) navigations.push(frame.url())
  })
  try {
    const errors = await install(page, source, locale, exchange, boundary)
    const captures = await closeAndReopen(page, boundary)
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
          .getByRole('main')
          .ariaSnapshot({ timeout: 1000 })
          .catch(() => ''),
      }),
      { cause: error },
    )
  } finally {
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
