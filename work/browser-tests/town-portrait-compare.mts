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
import { silenceTestAudio } from './silent-audio.mts'
import { launchForCapture } from './stable-capture.mts'
import type { BinaryLike } from 'node:crypto'
import type { Browser, Page } from 'playwright'

interface Viewport {
  width: number
  height: number
}

interface Evidence {
  entry: string
  engine: string
  locale: string
  viewport: Viewport
  faction: string
  changedPixels: number
  assertions: Array<string>
  expectedSha256: string
  actualSha256: string
}

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const viewports = [
  { width: 320, height: 568 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const factions = [
  'castle',
  'rampart',
  'tower',
  'inferno',
  'necropolis',
  'dungeon',
  'stronghold',
  'fortress',
  'conflux',
  'goonk',
]
const contentTypes: Record<string, string> = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.png': 'image/png',
}

const hash: (bytes: BinaryLike) => string = (bytes) =>
  createHash('sha256').update(bytes).digest('hex')

function fixture(locale: string, viewport: Viewport): string {
  const townButtons = factions
    .map((name) => `<button type="button" value="${name}">${name}</button>`)
    .join('')

  return `<!doctype html><html class="goonk-mobile" lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/web/h3-theme.css">
    <style>
      body {margin:0}
      #mobile-app {position:relative;width:100%;height:${viewport.height - 70}px;overflow:hidden}
      .mobile-play {position:relative;width:100%;height:100%}
      nav {height:70px;overflow:auto}
      canvas {display:block}
    </style>
    <nav aria-label="Fixture towns">${townButtons}<button type="button" value="map">Map</button></nav>
    <main id="mobile-app"><div class="mobile-play">
      <canvas aria-label="Town screen" width="${viewport.width}" height="${viewport.height - 70}"></canvas>
    </div></main><output aria-label="Engine command"></output>
    <script type="module">
      import { setLanguage } from '/web/i18n.mjs'
      import { createTownPortrait } from '/web/town-portrait.mjs'
      setLanguage(${JSON.stringify(locale)})
      const root = document.getElementById('mobile-app')
      const scene = root.querySelector('canvas')
      const context = scene.getContext('2d')
      const log = document.querySelector('output')
      let state = {mode:'map'}
      const painter = createTownPortrait({
        root, scene, getState: () => state,
        asset: (name) => '/test-goonk-art/' + name,
        command: (...args) => { log.textContent = args.join(',') },
      })
      for (const button of document.querySelectorAll('nav button')) {
        button.onclick = () => {
          const faction = button.value
          const townFaction = (faction === 'goonk' ? 'goonk:' : 'core:') + faction
          log.textContent = ''
          root.dataset.mode = faction === 'map' ? 'map' : 'town'
          state = faction === 'map' ? { mode:'map' } : {
            mode:'town',townFaction,
            buildings:[{id:1,key:townFaction.split(':')[0]+':fort',name:'Fort',built:true,upgradeId:-1}],
          }
        }
      }
      function paint() {
        painter.paint(context, scene.width, scene.height, state, true)
        if (painter.prepare(state)) {
          root.dataset.artwork = state.townFaction?.split(':').at(-1) ?? 'map'
        }
        requestAnimationFrame(paint)
      }
      requestAnimationFrame(paint)
    </script>`
}

async function setup(
  page: Page,
  source: string,
  locale: string,
  viewport: Viewport,
): Promise<Array<string>> {
  const errors: Array<string> = []
  page.on('pageerror', (error) => errors.push(error.message))
  await silenceTestAudio(page)
  await page.route('**/*', async (route) => {
    const { origin: sourceOrigin, pathname } = new URL(route.request().url())
    if (sourceOrigin !== origin) return route.abort()

    if (pathname === '/fixture') {
      return route.fulfill({
        contentType: 'text/html',
        body: fixture(locale, viewport),
      })
    }

    const mime = contentTypes[extname(pathname)]
    if (!mime) return route.fulfill({ status: 404 })

    if (pathname.startsWith('/test-goonk-art/goonk/')) {
      const file = pathname.slice('/test-goonk-art/'.length)

      return route.fulfill({
        contentType: mime,
        path: join(source, 'mod/goonk/Content/Sprites2x', file),
      })
    }

    if (!pathname.startsWith('/web/')) return route.fulfill({ status: 404 })

    return route.fulfill({
      contentType: mime,
      path: findBrowserModuleFile(source, pathname.slice(1)),
    })
  })
  await page.goto(origin + '/fixture')
  assert.deepEqual(errors, [], 'load the exact town modules')

  return errors
}

async function sample(
  page: Page,
  source: string,
  locale: string,
  viewport: Viewport,
): Promise<Map<string, Buffer>> {
  const errors = await setup(page, source, locale, viewport)
  const controls = page.getByRole('navigation', { name: 'Fixture towns' })
  const surface = page.getByRole('main')
  const overlay = surface.getByRole('region', { name: 'Bâtiments de la ville' })
  const physicalOverlay = surface.getByRole('region', {
    includeHidden: true,
  })
  const command = page.getByLabel('Engine command')
  const states = new Map<string, Buffer>()
  try {
    await expect(surface).toHaveAttribute('data-artwork', 'map')
    for (const faction of factions) {
      await controls.getByRole('button', { name: faction, exact: true }).click()
      await expect(surface).toHaveAttribute('data-artwork', faction)
      await expect(overlay).toHaveAttribute('data-faction', faction)
      const fort = overlay.getByRole('button', { name: 'Fort', exact: true })
      await fort.press('Enter')
      await expect(fort).toBeFocused()
      await expect(fort.getByText('Fort', { exact: true })).toBeVisible()
      await expect(command).toHaveText('39,1')
      states.set(
        faction,
        await surface.screenshot({ animations: 'disabled', caret: 'hide' }),
      )
      await controls.getByRole('button', { name: 'Map', exact: true }).click()
      await expect(overlay).toBeHidden()
      if (source === workspace) await expect(physicalOverlay).toHaveCount(0)

      await expect(surface.getByLabel('Town screen')).toBeVisible()
    }

    assert.deepEqual(errors, [])

    return states
  } catch (error) {
    throw new Error(
      JSON.stringify({
        reference: source === reference,
        locale,
        viewport,
        errors,
      }),
      { cause: error },
    )
  }
}

async function compare(
  browser: Browser,
  engine: string,
  viewport: Viewport,
  locale: string,
): Promise<Array<Evidence>> {
  if (output === undefined) {
    throw new Error('Missing output directory')
  }

  const [before, after] = await Promise.all(
    [reference, workspace].map(async (source) => {
      if (source === undefined) {
        throw new Error('Missing source directory')
      }

      const page = await browser.newPage({
        viewport,
        reducedMotion: 'reduce',
        hasTouch: true,
      })
      try {
        return await sample(page, source, locale, viewport)
      } finally {
        await page.close()
      }
    }),
  )
  if (before === undefined) {
    throw new Error('Missing before states')
  }

  if (after === undefined) {
    throw new Error('Missing after states')
  }

  const evidence: Array<Evidence> = []
  for (const faction of factions) {
    const key = `${engine}-${locale}-${viewport.width}-${faction}`
    const expected = before.get(faction)
    const actual = after.get(faction)
    if (expected === undefined) {
      throw new Error('Missing expected image')
    }

    if (actual === undefined) {
      throw new Error('Missing actual image')
    }

    await writeFile(join(output, key + '-expected.png'), expected)
    await writeFile(join(output, key + '-actual.png'), actual)
    const { changedPixels } = compareStorybookPixels(expected, actual)
    evidence.push({
      entry: 'town-portrait',
      engine,
      locale,
      viewport,
      faction,
      changedPixels,
      assertions: [
        'faction-visible',
        'fort-caption',
        'keyboard-activation',
        'native-command',
        'overlay-detached',
        'canvas-retained',
      ],
      expectedSha256: hash(expected),
      actualSha256: hash(actual),
    })
  }

  return evidence
}

const evidence: Array<Evidence> = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of ['fr', 'en']) {
      for (const viewport of viewports) {
        evidence.push(...(await compare(browser, engine, viewport, locale)))
      }
    }
  } finally {
    await browser.close()
  }
}

if (output === undefined) {
  throw new Error('Missing output directory')
}

await writeFile(
  join(output, 'comparison.json'),
  JSON.stringify(evidence, null, 2) + '\n',
)
assert.equal(evidence.length, 160)
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
