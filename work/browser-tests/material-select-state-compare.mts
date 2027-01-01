import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { launchForCapture } from './stable-capture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mts'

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
    label: 'Filtre d’armée',
    locked: 'Réserve en lecture seule',
    all: 'Toutes les armées',
    commanders: 'Commandants',
  },
  en: {
    label: 'Army filter',
    locked: 'Read-only reserve',
    all: 'All armies',
    commanders: 'Commanders',
  },
}

type Copy = typeof languages.fr

function fixture({ label, locked, all, commanders }: Copy): string {
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <main><div id="select"></div><div id="locked"></div></main>
    <script type="module">
      import { renderMaterialSelect } from '/web/ui/mui-runtime.mjs'
      const names = ${JSON.stringify({ label, locked, all, commanders })}
      const options = [{value:'all',label:names.all}, {value:'commanders',label:names.commanders}]
      const active = document.querySelector('#select')
      const lockedHost = document.querySelector('#locked')
      function render(value) {
        renderMaterialSelect(active, { options, value, label:names.label, onChange:render })
      }
      render('all')
      renderMaterialSelect(lockedHost, {
        options, value:'commanders', label:names.locked, disabled:true, onChange:() => {},
      })
    </script>`
}

const hash = (data: Buffer): string =>
  createHash('sha256').update(data).digest('hex')

async function sample(page: Page, source: string, terms: Copy): Promise<Shots> {
  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  await silenceTestAudio(page)
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()

    if (url.pathname === '/fixture') {
      return route.fulfill({ contentType: 'text/html', body: fixture(terms) })
    }

    if (url.pathname === '/web/ui/mui-runtime.mjs') {
      return route.fulfill({
        contentType: 'text/javascript',
        path: findBrowserModuleFile(source, url.pathname.slice(1)),
      })
    }

    return route.fulfill({ status: 404 })
  })
  await page.goto(origin + '/fixture')
  const active = page.getByRole('combobox', { name: terms.label })
  const locked = page.getByRole('combobox', { name: terms.locked })
  await active.waitFor()
  await locked.waitFor()
  assert.ok(await active.isEnabled())
  assert.ok(await locked.isDisabled())
  assert.equal(await locked.textContent(), terms.commanders)

  const capture = (): Promise<Buffer> =>
    page.screenshot({ animations: 'disabled', caret: 'hide' })

  const closed = await capture()
  await active.press('ArrowDown')
  const list = page.getByRole('listbox')
  await list.waitFor()
  assert.equal(
    await list.getByRole('option', { selected: true }).textContent(),
    terms.all,
  )
  const bounds = await list.boundingBox()
  const viewport = page.viewportSize()
  assert.ok(bounds && viewport && bounds.x >= 0 && bounds.y >= 0)
  assert.ok(bounds.x + bounds.width <= viewport.width + 1)
  assert.ok(bounds.y + bounds.height <= viewport.height + 1)
  const expanded = await capture()
  await page.keyboard.press('Escape')
  await list.waitFor({ state: 'detached' })
  assert.equal(await active.getAttribute('aria-expanded'), 'false')
  assert.equal(
    await page.getByRole('combobox', { name: terms.label }).textContent(),
    terms.all,
  )
  await expect(active).toBeFocused()
  const restored = await capture()
  await active.press('ArrowDown')
  await list.getByRole('option', { name: terms.commanders }).click()
  await list.waitFor({ state: 'detached' })
  assert.equal(await active.textContent(), terms.commanders)
  assert.deepEqual(pageErrors, [])

  return [
    {
      state: 'closed',
      image: closed,
      checks: ['enabled', 'disabled', 'readonly-value'],
    },
    {
      state: 'expanded',
      image: expanded,
      checks: ['selected-option', 'menu-geometry'],
    },
    {
      state: 'restored',
      image: restored,
      checks: [
        'focus-restored',
        'menu-detached',
        'selection-committed',
        'no-page-error',
      ],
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
            captures.push(await sample(page, source, terms))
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
assert.equal(evidence.length, 48)
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
