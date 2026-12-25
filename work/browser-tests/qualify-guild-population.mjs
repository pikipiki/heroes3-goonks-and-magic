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

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const words = {
  fr: {
    details: 'Détails',
    kingdom: 'Royaume à consulter',
    players: ['Bleu', 'Rose'],
  },
  en: {
    details: 'Details',
    kingdom: 'Kingdom to inspect',
    players: ['Blue', 'Pink'],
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

function fixture(locale, count) {
  const players = Array.from({ length: count }, (_unused, color) => ({
    color,
    hero: `Hero ${color + 1}`,
    creature: ['Pikeman', 'Archer'][color % 2],
    personality: 'Explorer',
    primarySkills: [color + 1, 2, 3, 4],
  }))
  const rows = ['Towns', 'Heroes', 'Gold'].map((label) => ({
    label,
    ranks: Object.fromEntries(players.map(({ color }) => [color, color + 1])),
  }))
  const state = {
    mode: 'dialog',
    dialogKind: 'thieves-guild',
    thievesGuild: { players, rows },
  }
  return `<!doctype html><html lang="${locale}">
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
  <link rel="stylesheet" href="/web/mobile-upgrade.css"><link rel="stylesheet" href="/web/thieves-guild.css">
  <canvas id="canvas" width="800" height="600"></canvas>
  <script>window.Module={_vcmiOnlineRoomAction(){},_vcmiMobileEnable(){},_vcmiMobileCommand(){},_vcmiMobilePointer(){}};</script>
  <script type="module">
    import { setLanguage } from '/web/i18n.mjs';
    setLanguage(${JSON.stringify(locale)});
    window.addEventListener('goonk-mobile-mounted', () => {
      dispatchEvent(new CustomEvent('goonk-state', {detail:${JSON.stringify(state)}}));
    }, {once:true});
    await import('/web/mobile.mjs');
  </script>`
}

async function install(page, source, locale, count) {
  const rejects = []
  page.on('pageerror', (error) => rejects.push(error.message))
  await page.route('**/*', (route) => {
    const request = new URL(route.request().url())
    if (request.origin !== origin) return route.abort()
    if (request.pathname === '/fixture')
      return route.fulfill({
        contentType: 'text/html',
        body: fixture(locale, count),
      })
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

async function observe(browser, viewport, locale, count, source) {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  try {
    const errors = await install(page, source, locale, count)
    const listing = page.getByRole('table')
    await expect(listing.getByRole('columnheader')).toHaveCount(count + 1)
    await expect(listing.getByRole('row')).toHaveCount(4)
    const captures = count === 8 ? { rankings: await stableCapture(page) } : {}
    const names = words[locale]
    await page.getByRole('tab', { name: names.details }).press('Enter')
    const choice = page.getByRole('combobox', { name: names.kingdom })
    await expect(choice).toBeVisible()
    await choice.press('Enter')
    await expect(page.getByRole('option')).toHaveCount(count)
    await page
      .getByRole('option', {
        name: names.players[count === 2 ? 0 : 1],
        exact: true,
      })
      .click()
    await expect(page.getByText(`Hero ${count}`, { exact: true })).toBeVisible()
    await expect(listing).toBeHidden()
    captures[`profile-${count}`] = await stableCapture(page)
    assert.deepEqual(errors, [])
    return captures
  } finally {
    await page.close()
  }
}

const evidence = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of Object.keys(words)) {
      for (const viewport of viewports) {
        for (const count of [2, 8]) {
          const expected = await observe(
            browser,
            viewport,
            locale,
            count,
            reference,
          )
          const actual = await observe(
            browser,
            viewport,
            locale,
            count,
            workspace,
          )
          for (const [state, bytes] of Object.entries(actual)) {
            const key = `${state}-${engine}-${locale}-${viewport.width}`
            await writeFile(
              join(output, `${key}-expected.png`),
              expected[state],
            )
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
              count,
              changedPixels,
              expectedSha256: sha(expected[state]),
              actualSha256: sha(bytes),
            })
          }
        }
      }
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
