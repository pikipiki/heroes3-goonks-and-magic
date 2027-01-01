import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { extname, join } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { launchForCapture } from './stable-capture.mts'
import { silenceTestAudio } from './silent-audio.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mts'

import { requireFixture } from './file-response-fixture.mts'
import type { Shots } from './comparison-shots.types.mts'
import type { Page } from 'playwright-core'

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
const languages = {
  fr: {
    label: 'Ressources du royaume',
    update: 'Actualiser les ressources',
    clear: 'Retirer les données',
    restore: 'Rétablir les données',
    gold: 'Or',
  },
  en: {
    label: 'Kingdom resources',
    update: 'Update resources',
    clear: 'Remove data',
    restore: 'Restore data',
    gold: 'Gold',
  },
}

function fixture(
  locale: string,
  { update, clear, restore }: typeof languages.fr,
): string {
  const sheets = [
    'mobile',
    'h3-theme',
    'mobile-upgrade',
    'mobile-refinement',
    'mobile-compact',
  ]

  return `<!doctype html><html class="goonk-mobile" lang="${locale}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    ${sheets.map((sheet) => `<link rel="stylesheet" href="/web/${sheet}.css">`).join('')}
    <section id="mobile-app" data-mode="map" data-has-resources="true">
      <header class="mobile-top"><span class="mobile-brand">GOONK</span><div class="mobile-resources"></div></header>
      <main class="mobile-play"><button id="update" type="button">${update}</button><button id="clear" type="button">${clear}</button><button id="restore" type="button">${restore}</button></main>
    </section>
    <script type="module">
      import { setLanguage } from '/web/i18n.mjs'
      import { renderResources } from '/web/resources.mjs'
      import { createPanelMount } from '/web/ui/panel-mount.mjs'
      setLanguage(${JSON.stringify(locale)})
      const shell = document.getElementById('mobile-app')
      const list = document.querySelector('.mobile-resources')
      const mount = createPanelMount(list, shell)
      const resourceTypes = Array.from({length: 8}, (_, id) => ({id, ...(id === 7 ? { key:'mithril', name:'Mithril' } : {})}))
      const large = [98765, 98765, 98765, 98765, 98765, 98765, 9999999, 98765]
      function render(values) {
        const ready = renderResources(list, values, resourceTypes)
        mount.toggle(ready)
        shell.dataset.hasResources = String(ready)
      }
      const updated = [...large.slice(0, 6), 1234567, 98765]
      render(large)
      document.getElementById('update').addEventListener('click', () => render(updated))
      document.getElementById('clear').addEventListener('click', () => render(undefined))
      document.getElementById('restore').addEventListener('click', () => render(updated))
    </script>`
}

const mime: Record<string, string> = {
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

const hash = (data: Buffer): string =>
  createHash('sha256').update(data).digest('hex')

async function setup(
  page: Page,
  source: string,
  locale: string,
  terms: typeof languages.fr,
): Promise<string[]> {
  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  await silenceTestAudio(page)
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()

    if (url.pathname === '/fixture') {
      return route.fulfill({
        contentType: 'text/html',
        body: fixture(locale, terms),
      })
    }

    if (!url.pathname.startsWith('/web/')) return route.fulfill({ status: 404 })

    try {
      return await route.fulfill(
        requireFixture(
          {
            contentType: mime[extname(url.pathname)],
            path: findBrowserModuleFile(source, url.pathname.slice(1)),
          },
          'file',
        ),
      )
    } catch (error) {
      if (typeof error !== 'object') {
        throw error
      }

      if (error === null) {
        throw error
      }

      if (!('code' in error)) {
        throw error
      }

      if (error.code !== 'ENOENT') throw error

      return route.fulfill({ status: 404 })
    }
  })
  await page.goto(origin + '/fixture')

  return pageErrors
}

async function sample(
  page: Page,
  source: string,
  locale: string,
  terms: typeof languages.fr,
): Promise<Shots> {
  const pageErrors = await setup(page, source, locale, terms)
  const list = page.getByRole('list', { name: terms.label })
  await expect(list.getByRole('listitem')).toHaveCount(8)
  const gold = list.getByRole('listitem', { name: new RegExp(terms.gold) })
  await expect(gold).toHaveText('9 999 999')
  await expect(list.getByRole('listitem', { name: /Mithril/ })).toBeVisible()
  const viewport = page.viewportSize()
  assert.ok(viewport)
  for (const resource of await list.getByRole('listitem').all()) {
    const bounds = await resource.boundingBox()
    assert.ok(bounds && bounds.x >= 0 && bounds.y >= 0)
    assert.ok(bounds.x + bounds.width <= viewport.width + 1)
    assert.ok(bounds.y + bounds.height <= viewport.height + 1)
  }

  const large = await list.screenshot({ animations: 'disabled', caret: 'hide' })
  await page.getByRole('button', { name: terms.update }).click()
  await expect(gold).toHaveText('1 234 567')
  await expect(list.getByRole('listitem')).toHaveCount(8)
  const updated = await list.screenshot({
    animations: 'disabled',
    caret: 'hide',
  })
  await page.getByRole('button', { name: terms.clear }).click()
  await expect(list).toHaveCount(0)
  await expect(page.getByRole('list', { includeHidden: true })).toHaveCount(0)
  await page.mouse.move(0, 0)
  const unavailable = await page.screenshot({
    animations: 'disabled',
    caret: 'hide',
  })
  await page.getByRole('button', { name: terms.restore }).click()
  await expect(list.getByRole('listitem')).toHaveCount(8)
  await expect(gold).toHaveText('1 234 567')
  const restored = await list.screenshot({
    animations: 'disabled',
    caret: 'hide',
  })
  assert.deepEqual(pageErrors, [])

  return [
    {
      state: 'large',
      image: large,
      checks: ['full-gold-value', 'eight-resources', 'viewport-geometry'],
    },
    {
      state: 'updated',
      image: updated,
      checks: ['new-full-value', 'resource-count-retained', 'no-page-error'],
    },
    {
      state: 'unavailable',
      image: unavailable,
      checks: ['list-unmounted', 'no-stale-rows'],
    },
    {
      state: 'restored',
      image: restored,
      checks: ['same-source-restores-values', 'eight-resources-restored'],
    },
  ]
}

await mkdir(output, { recursive: true })
const evidence = []
for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(engine)
  try {
    for (const [locale, terms] of Object.entries(languages)) {
      for (const viewport of viewports) {
        const captures: Shots[] = []
        for (const source of [reference, workspace]) {
          const page = await browser.newPage({
            viewport,
            reducedMotion: 'reduce',
            hasTouch: true,
          })
          try {
            captures.push(await sample(page, source, locale, terms))
          } finally {
            await page.close()
          }
        }

        const [expected, actual] = captures
        if (expected === undefined) {
          throw new Error('Missing reference')
        }

        if (actual === undefined) {
          throw new Error('Missing capture')
        }

        for (const [index, result] of actual.entries()) {
          const expectedResult: Shots[number] | undefined = expected[index]
          if (expectedResult === undefined) {
            throw new Error('Missing expected result')
          }

          assert.equal(result.state, expectedResult.state)
          const prefix = `${engineName}-${locale}-${viewport.width}-${result.state}`
          const comparison = compareStorybookPixels(
            expectedResult.image,
            result.image,
          )
          await writeFile(
            join(output, prefix + '-expected.png'),
            expectedResult.image,
          )
          await writeFile(join(output, prefix + '-actual.png'), result.image)
          evidence.push({
            engineName,
            locale,
            viewport,
            state: result.state,
            checks: result.checks,
            changedPixels: comparison.changedPixels,
            referenceSHA256: hash(expectedResult.image),
            candidateSHA256: hash(result.image),
          })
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
assert.equal(evidence.length, 64)
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
