import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import type { Buffer } from 'node:buffer'
import type { Browser } from '../../tests/quality/node_modules/playwright/test.mjs'

interface Measurement {
  opaque: number
  outline: number
  red: number
  outside: number
  changedOpaque: number
}

interface Screenshot {
  label: string
  result: Measurement
  image: Buffer
}

interface RouteLike {
  request(): {
    url(): string
    postDataJSON(): Measurement[]
  }
  fulfill(options: {
    contentType?: string
    body?: Buffer
    path?: string
    status?: number
  }): Promise<void>
  abort(): Promise<void>
}

interface CaseEntry {
  engine: string
  title: string
  counts: Measurement
  sha256: string
}

const [workspace, reference, output] = process.argv.slice(2)
if (workspace === undefined) {
  throw new Error('Missing workspace path')
}

if (reference === undefined) {
  throw new Error('Missing reference path')
}

if (output === undefined) {
  throw new Error('Missing output path')
}

const fixture = await readFile(
  new URL('./sprite-outline-fixture.html', import.meta.url),
)
const spritePath = 'mod/goonk/Content/Sprites2x/goonk/structure-tavern.png'
const files: Array<[string, string, string]> = [
  ['/image-outline.mjs', 'web/image-outline.mjs', 'text/javascript'],
  ['/tavern.png', spritePath, 'image/png'],
]
const labels: string[] = [
  'Full tavern sprite outline',
  'Cropped tavern sprite outline',
]

const hash = (bytes: Buffer): string =>
  createHash('sha256').update(bytes).digest('hex')

async function capture(
  browser: Browser,
  directory: string,
): Promise<Screenshot[]> {
  const page = await browser.newPage({ viewport: { width: 568, height: 320 } })
  const errors: string[] = []
  const observations: Measurement[][] = []
  page.on('pageerror', (error: Error): number => errors.push(error.message))
  try {
    await page.route(
      'http://127.0.0.1/**',
      async (route: RouteLike): Promise<void> => {
        const { pathname } = new URL(route.request().url())
        if (pathname === '/fixture')
          return route.fulfill({ contentType: 'text/html', body: fixture })

        if (pathname === '/measurements') {
          observations.push(route.request().postDataJSON())

          return route.fulfill({ status: 204 })
        }

        const file = files.find(([name]) => name === pathname)
        if (!file) return route.abort()

        const [, path, contentType] = file

        return route.fulfill({
          contentType,
          path: findBrowserModuleFile(directory, path),
        })
      },
    )
    await page.goto('http://127.0.0.1/fixture')
    await expect(page.getByRole('status')).toHaveText(
      'Measured both sprite outlines',
    )
    assert.equal(observations.length, 1)
    if (observations[0] === undefined) {
      throw new Error('Missing measurement')
    }

    assert.equal(observations[0].length, labels.length)
    const screenshots: Screenshot[] = []
    for (const [index, label] of labels.entries()) {
      const result: Measurement | undefined = observations[0][index]
      if (result === undefined) {
        throw new Error('Missing measurement for label')
      }

      assert(
        result.opaque > 0 && result.outline > 0 && result.red > 0,
        JSON.stringify(result),
      )
      assert.equal(result.outside, 0, JSON.stringify(result))
      assert.equal(result.changedOpaque, 0, JSON.stringify(result))
      const canvas = page.getByRole('img', { name: label, exact: true })
      await expect(canvas).toBeVisible()
      screenshots.push({
        label,
        result,
        image: await canvas.screenshot({ animations: 'disabled' }),
      })
    }

    assert.deepEqual(errors, [])

    return screenshots
  } finally {
    await page.close()
  }
}

const cases: CaseEntry[] = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await driver.launch()
  try {
    const expected = await capture(browser, reference)
    const actual = await capture(browser, workspace)
    for (const [index, item] of actual.entries()) {
      const title = index === 0 ? 'full' : 'cropped'
      if (expected[index] === undefined) {
        throw new Error('Missing expected capture')
      }

      assert.deepEqual(item.result, expected[index].result)
      assert(
        item.image.equals(expected[index].image),
        'Visual difference for ' + engine + ' ' + title,
      )
      for (const [kind, shot] of [
        ['expected', expected[index]],
        ['actual', item],
      ] satisfies Array<[string, Screenshot]>) {
        await writeFile(
          resolve(output, engine + '-' + title + '-' + kind + '.png'),
          shot.image,
        )
      }

      cases.push({
        engine,
        title,
        counts: item.result,
        sha256: hash(item.image),
      })
    }
  } finally {
    await browser.close()
  }
}

assert.equal(cases.length, 4)
await writeFile(
  resolve(output, 'comparison.json'),
  JSON.stringify(cases, null, 2) + '\n',
)
