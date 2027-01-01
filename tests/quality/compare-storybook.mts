import { requireFixture } from '../../work/browser-tests/file-response-fixture.mts'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { PNG } from 'pngjs'
import { compareStorybookPixels } from './storybook-pixels.mts'
import { visualExitCode } from './visual-changes.mts'
import { launchForCapture } from '../../work/browser-tests/stable-capture.mts'
import type { Browser, Page } from 'playwright'

const storybook = fileURLToPath(new URL('./storybook-static', import.meta.url))
const origin = 'http://storybook.test'
const formats = [
  { width: 320, height: 568 },
  { width: 640, height: 360 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const stories: readonly (
  | { id: string; name: string; ready: 'spinbutton'; trigger?: never }
  | { id: string; name: string; trigger: 'Recruter' | 'Recruit'; ready?: never }
)[] = [
  {
    id: 'recrutement-quantité--stock-disponible',
    name: 'quantite-fr',
    ready: 'spinbutton',
  },
  {
    id: 'recrutement-quantité--available-stock',
    name: 'quantity-en',
    ready: 'spinbutton',
  },
  {
    id: 'recrutement-quantité--stock-epuise',
    name: 'stock-epuise',
    ready: 'spinbutton',
  },
  {
    id: 'recrutement-confirmation--confirmer-le-recrutement',
    name: 'confirmation-fr',
    trigger: 'Recruter',
  },
  {
    id: 'recrutement-confirmation--confirm-recruitment',
    name: 'confirmation-en',
    trigger: 'Recruit',
  },
]
const contentTypes: Partial<Record<string, string>> = {
  '.html': 'text/html',
  '.json': 'application/json',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

async function openCapturePage(
  browser: Browser,
  directory: string,
  viewport: (typeof formats)[number],
): Promise<{ page: Page; failures: string[] }> {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    colorScheme: 'dark',
  })
  const failures: string[] = []
  page.on('pageerror', (error) => failures.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400)
      failures.push(`${response.status()} ${response.url()}`)
  })
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    const file = resolve(directory, '.' + decodeURIComponent(url.pathname))
    if (url.origin !== origin || !file.startsWith(directory + sep))
      return route.abort()

    try {
      await route.fulfill(
        requireFixture(
          {
            path: file,
            contentType: contentTypes[extname(file)],
          },
          'file',
        ),
      )
    } catch (error) {
      if (error === null || error === undefined) {
        throw new TypeError(
          `Cannot read properties of ${error} (reading 'code')`,
        )
      }

      if (typeof error !== 'object' && typeof error !== 'function') {
        throw error
      }

      if (!('code' in error)) {
        throw error
      }

      if (error.code !== 'ENOENT') throw error

      await route.fulfill({ status: 404 })
    }
  })
  page.setDefaultTimeout(7500)

  return { page, failures }
}

async function capture(
  page: Page,
  story: (typeof stories)[number],
): Promise<Buffer> {
  const query = new URLSearchParams({
    id: story.id,
    viewMode: 'story',
    embed: 'true',
  })
  await page.goto(`${origin}/iframe.html?${query}`)
  if (story.trigger) {
    await page.getByRole('button', { name: story.trigger, exact: true }).click()
    await page.getByRole('dialog').waitFor()
    await page.mouse.move(0, 0)
  } else {
    await page.getByRole(story.ready).waitFor()
  }

  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((image) => image.decode()))
  })

  return page.screenshot({ animations: 'disabled', caret: 'hide' })
}

async function compareViewport(
  browser: Browser,
  browserName: string,
  viewport: (typeof formats)[number],
  directories: { reference: string; current: string; output: string },
): Promise<
  {
    browserName: string
    viewport: (typeof formats)[number]
    story: string
    changedPixels: number
  }[]
> {
  const reference = await openCapturePage(
    browser,
    directories.reference,
    viewport,
  )
  const current = await openCapturePage(browser, directories.current, viewport)
  const results = []
  try {
    for (const story of stories) {
      const expected = await capture(reference.page, story)
      const actual = await capture(current.page, story)
      const failures = [...reference.failures, ...current.failures]
      if (failures.length) throw new Error(failures.join('\n'))

      const { changedPixels, diff } = compareStorybookPixels(expected, actual)
      const prefix = resolve(
        directories.output,
        `${browserName}-${viewport.width}x${viewport.height}-${story.name}`,
      )
      results.push({ browserName, viewport, story: story.name, changedPixels })
      await writeFile(prefix + '-expected.png', expected)
      await writeFile(prefix + '-actual.png', actual)
      const diffFile = prefix + '-diff.png'
      if (changedPixels) await writeFile(diffFile, PNG.sync.write(diff))
      else await rm(diffFile, { force: true })
    }

    return results
  } finally {
    await Promise.all([reference.page.close(), current.page.close()])
  }
}

const [referenceDirectory, outputDirectory, currentDirectory = storybook] =
  process.argv.slice(2)
if (!referenceDirectory || !outputDirectory) {
  throw new Error(
    'Usage: compare-storybook.mjs <reference build> <output> [current build]',
  )
}

const directories = {
  reference: resolve(referenceDirectory),
  current: resolve(currentDirectory),
  output: resolve(outputDirectory),
}
await mkdir(directories.output, { recursive: true })
const comparisons = []
for (const [browserName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(engine)
  try {
    for (const viewport of formats) {
      comparisons.push(
        ...(await compareViewport(browser, browserName, viewport, directories)),
      )
    }
  } finally {
    await browser.close()
  }
}

const failures = comparisons.filter(({ changedPixels }) => changedPixels > 0)
await writeFile(
  resolve(directories.output, 'report.json'),
  JSON.stringify(comparisons, null, 2),
)
console.log(
  `${comparisons.length} Storybook comparisons, ${failures.length} differences.`,
)
process.exitCode = visualExitCode('storybook', failures.length)
