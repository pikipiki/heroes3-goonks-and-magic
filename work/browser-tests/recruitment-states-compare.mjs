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
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mjs'
import { silenceTestAudio } from './silent-audio.mjs'
import { launchForCapture } from './stable-capture.mjs'

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const viewports = [
  { width: 320, height: 568 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const phrases = {
  fr: {
    building: 'Guilde de test',
    sold: 'Stock épuisé',
    unlock: 'Comment débloquer',
  },
  en: { building: 'Test guild', sold: 'Sold out', unlock: 'How to unlock' },
}
const features = {
  key: '',
  icon: '',
  attack: 0,
  defense: 0,
  damageMin: 0,
  damageMax: 0,
  health: 0,
  speed: 0,
}
const lockedName = /^Royal Sentinel/u
const lockedStatus =
  /^Royal Sentinel, (form II, locked|forme II, verrouillée)$/u
const unlockedName = /^Sentinel/u
const unlockedStatus = /^Sentinel, (form I, unlocked|forme I, débloquée)$/u
const base = {
  mode: 'fort',
  day: 1,
  turn: true,
  townFaction: 'core:tower',
  resources: [20, 20, 20, 20, 20, 20, 5000],
  armies: [],
  fortRows: [],
  previewUnits: [],
  fortFamilies: [
    {
      level: 0,
      count: 0,
      variants: [
        {
          id: 13,
          ...features,
          name: 'Sentinel',
          level: 0,
          rank: 0,
          count: 0,
          built: true,
          cost: [0, 0, 0, 0, 0, 0, 80],
        },
        {
          id: 14,
          ...features,
          name: 'Royal Sentinel',
          level: 0,
          rank: 1,
          count: 0,
          built: false,
          requiredBuildingId: 52,
          cost: [0, 0, 0, 0, 0, 0, 125],
        },
      ],
    },
  ],
}

function fixture(locale, names) {
  const sheets = [
    'mobile',
    'h3-theme',
    'mobile-upgrade',
    'mobile-refinement',
    'mobile-compact',
    'recruitment-view',
  ]
  const state = {
    ...base,
    buildings: [
      {
        id: 52,
        key: 'core:dwellingLvl5',
        name: 'Sanctuary',
        allowed: false,
        state: 8,
        missingPrerequisites: [0],
      },
      {
        id: 0,
        key: 'core:mageGuild1',
        name: names.building,
        allowed: true,
        state: 7,
      },
    ],
  }
  return `<!doctype html><html class="goonk-mobile" lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    ${sheets.map((sheet) => `<link rel="stylesheet" href="/web/${sheet}.css">`).join('')}
    <section id="mobile-viewport"><main id="mobile-app" data-mode="fort">
      <header class="mobile-top"><button type="button" id="game-menu-toggle" aria-label="Menu">≡</button></header>
      <div class="mobile-play"><canvas id="mobile-scene" width="800" height="600"></canvas></div>
      <nav class="mobile-nav"></nav><div class="mobile-recruit-amount"><input type="number" aria-label="Quantity"></div>
    </main></section><output aria-label="Fixture command"></output>
    <script type="module">
      import { setLanguage } from '/web/i18n.mjs'
      import { createCreaturePresentation } from '/web/creature-presentation.mjs'
      setLanguage(${JSON.stringify(locale)})
      const root = document.getElementById('mobile-app')
      const status = document.querySelector('output')
      const renderer = createCreaturePresentation({
        root,
        command(action) { if (action === 61) status.textContent = 'unexpected purchase' },
        pointer() {},
        openBuildings(id, name, unit) { status.textContent = [id,name,unit].join(',') },
      })
      renderer.update(${JSON.stringify(state)})
    </script>`
}

const contentTypes = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
}
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')

async function setup(page, source, locale) {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await silenceTestAudio(page)
  await page.route('**/*', async (route) => {
    const { origin: sourceOrigin, pathname } = new URL(route.request().url())
    if (sourceOrigin !== origin) return route.abort()
    if (pathname === '/fixture') {
      return route.fulfill({
        contentType: 'text/html',
        body: fixture(locale, phrases[locale]),
      })
    }
    const mime = contentTypes[extname(pathname)]
    if (!pathname.startsWith('/web/') || !mime)
      return route.fulfill({ status: 404 })
    return route.fulfill({
      contentType: mime,
      path: findBrowserModuleFile(source, pathname.slice(1)),
    })
  })
  await page.goto(origin + '/fixture')
  return errors
}

async function stableCapture(capture) {
  let retained
  await expect
    .poll(async () => {
      const next = await capture()
      if (retained?.equals(next)) return true
      retained = next
      return false
    })
    .toBe(true)
  return retained
}

async function expectFormStatus(button, status) {
  const description = await button.getAttribute('aria-description')

  if (description === null) {
    await expect(button).toHaveAccessibleName(status)
  } else {
    await expect(button).toHaveAttribute('aria-description', status)
  }
}

async function sample(page, source, locale) {
  const errors = await setup(page, source, locale)
  try {
    assert.deepEqual(errors, [])
    const labels = phrases[locale]
    const sold = page.getByRole('button', { name: labels.sold, exact: true })
    const locked = page.getByRole('button', {
      name: lockedName,
    })
    const unlocked = page.getByRole('button', {
      name: unlockedName,
    })
    const command = page.getByLabel('Fixture command')
    const capture = () =>
      page.screenshot({ animations: 'disabled', caret: 'hide' })
    await expect(unlocked).toHaveAttribute('aria-pressed', 'true')
    await expectFormStatus(unlocked, unlockedStatus)
    await expect(sold).toBeDisabled()
    await expect(command).toBeEmpty()
    const outOfStock = await stableCapture(capture)
    await locked.click()
    await expect(locked).toHaveAttribute('aria-pressed', 'true')
    await expect(sold).toHaveCount(0)
    const unlock = page.getByRole('button', {
      name: labels.unlock,
      exact: true,
    })
    await expect(unlock).toBeEnabled()
    await expectFormStatus(locked, lockedStatus)
    const lockedForm = await capture()
    await unlock.press('Enter')
    await expect(command).toHaveText('52,Royal Sentinel,14')
    assert.deepEqual(errors, [])
    return { 'stock-empty': outOfStock, 'dwelling-locked': lockedForm }
  } catch (error) {
    throw new Error(
      JSON.stringify({ locale, viewport: page.viewportSize(), errors }),
      { cause: error },
    )
  }
}

async function runPair(browser, viewport, locale) {
  const images = []
  for (const source of [reference, workspace]) {
    const page = await browser.newPage({
      viewport,
      reducedMotion: 'reduce',
      hasTouch: true,
    })
    try {
      images.push(await sample(page, source, locale))
    } finally {
      await page.close()
    }
  }
  return images
}

const checks = {
  'stock-empty': [
    'specific-sold-out-status',
    'purchase-disabled',
    'command-absent',
  ],
  'dwelling-locked': [
    'locked-variant-announced',
    'unlock-action-enabled',
    'exact-native-building-command',
  ],
}
const evidence = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of Object.keys(phrases)) {
      for (const viewport of viewports) {
        const [before, after] = await runPair(browser, viewport, locale)
        for (const [state, actual] of Object.entries(after)) {
          const expected = before[state]
          const key = `${engine}-${locale}-${viewport.width}-${state}`
          await writeFile(join(output, key + '-expected.png'), expected)
          await writeFile(join(output, key + '-actual.png'), actual)
          const { changedPixels } = compareStorybookPixels(expected, actual)
          evidence.push({
            entry: 'recruitment-families',
            engine,
            locale,
            viewport,
            state,
            changedPixels,
            assertions: checks[state],
            expectedSha256: hash(expected),
            actualSha256: hash(actual),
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
assert.equal(evidence.length, 32)
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
