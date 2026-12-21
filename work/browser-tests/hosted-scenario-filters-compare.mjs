import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { extname, join, resolve } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { launchForCapture } from './stable-capture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mjs'

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const selected = process.env.HOSTED_FILTER_RESTORED_RETRY === '1'
const remaining = new Set(['webkit-fr-320', 'webkit-fr-716', 'webkit-en-716'])
const viewports = [
  { width: 320, height: 568 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const languages = {
  fr: {
    title: 'Cartes d’aventure',
    search: 'Chercher une carte',
    open: 'Créer une partie',
    filters: 'Filtres',
    size: 'Taille',
    reset: 'Réinitialiser',
    any: 'Indifférent',
    both: '2 cartes',
    one: '1 carte',
    empty: '0 cartes',
    noMatch: 'Aucune carte ne correspond à ces filtres.',
    island: 'Île Étoilée',
    desert: 'Grand Désert',
  },
  en: {
    title: 'Adventure maps',
    search: 'Search maps',
    open: 'Create a match',
    filters: 'Filters',
    size: 'Size',
    reset: 'Reset',
    any: 'Any',
    both: '2 maps',
    one: '1 map',
    empty: '0 maps',
    noMatch: 'No maps match your filters.',
    island: 'Star Island',
    desert: 'Great Desert',
  },
}

function fixture(locale, names) {
  return `<!doctype html><html class="goonk-mobile" lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
    <link rel="stylesheet" href="/web/lobby-choices.css"><link rel="stylesheet" href="/web/game-menu.css">
    <main id="mobile-app"><dialog id="game-menu" data-page="hosted-match" open>
      <button id="open-create" type="button">${names.open}</button>
      <div id="create-panel" class="game-menu-body"></div>
    </dialog></main>
    <script type="module">
      import { setLanguage } from '/web/i18n.mjs'
      import { mountHostedMatchCreation } from '/web/hosted-match-create.mjs'
      setLanguage(${JSON.stringify(locale)})
      const panel = document.getElementById('create-panel')
      const open = document.getElementById('open-create')
      const activate = mountHostedMatchCreation(panel, open, location.origin, ${locale === 'fr'}, () => {}, () => Promise.resolve())
      document.getElementById('game-menu').addEventListener('click', (event) => {
        const button = event.target.closest('button')
        if (button) activate(button)
      })
    </script>`
}

function catalogue(names, total) {
  const factions = [
    { id: 0, key: 'core:castle', name: 'Castle' },
    { id: 1, key: 'core:rampart', name: 'Rampart' },
  ]
  const seats = [
    { color: 0, human: true, computer: false },
    { color: 1, human: true, computer: true },
  ]
  const scenarios = [
    [names.island, 36],
    [names.desert, 144],
  ].map(([name, width], index) => ({
    id: 'Maps/Qualification-' + index,
    name,
    width,
    height: width,
    seats,
    castles: [factions, factions],
  }))
  return { scenarios: total === '2' ? scenarios : [], turnMinutes: [0, 5] }
}

const hash = (data) => createHash('sha256').update(data).digest('hex')
const mime = {
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
}

async function sample(page, source, locale, names) {
  const pageErrors = []
  const requests = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  await silenceTestAudio(page)
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/fixture') {
      return route.fulfill({
        contentType: 'text/html',
        body: fixture(locale, names),
      })
    }
    if (url.pathname === '/hosted/matches') {
      assert.equal(route.request().method(), 'GET')
      requests.push(url.searchParams.get('players'))
      return route.fulfill({
        json: catalogue(names, url.searchParams.get('players')),
      })
    }
    if (!url.pathname.startsWith('/web/')) return route.fulfill({ status: 404 })
    try {
      return await route.fulfill({
        contentType: mime[extname(url.pathname)],
        path: resolve(source, '.' + url.pathname),
      })
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      return route.fulfill({ status: 404 })
    }
  })
  await page.goto(origin + '/fixture')
  assert.deepEqual(pageErrors, [])
  await page.getByRole('button', { name: names.open }).click()
  await page.getByRole('button', { name: new RegExp(names.island) }).click()
  const dialog = page.getByRole('dialog', { name: names.title, exact: true })
  const filters = dialog.getByRole('button', {
    name: new RegExp(`^${names.filters}`),
  })
  const status = dialog
    .getByRole('status')
    .filter({ hasText: /^\d+ (?:carte|map)s?$/i })
  const search = dialog.getByRole('searchbox')
  const size = dialog.getByRole('combobox', { name: names.size })
  const reset = dialog.getByRole('button', {
    name: names.reset,
    includeHidden: true,
  })
  const desert = dialog.getByRole('button', { name: new RegExp(names.desert) })
  const island = dialog.getByRole('button', { name: new RegExp(names.island) })
  const capture = () =>
    page.screenshot({ animations: 'disabled', caret: 'hide' })

  await expect(status).toHaveText(names.both)
  await expect(filters).toHaveAttribute('aria-expanded', 'false')
  await expect(reset).toHaveCount(0)
  const initial = await capture()

  await filters.press('Enter')
  await expect(size).toBeVisible()
  const queryPosition = await search.boundingBox()
  await size.press('ArrowDown')
  const options = page.getByRole('listbox')
  await expect(options).toBeVisible()
  await options.getByRole('option', { name: 'XL', exact: true }).click()
  await expect(options).toHaveCount(0)
  await expect(status).toHaveText(names.one)
  await expect(island).toBeHidden()
  await expect(desert).toBeVisible()
  const filtered = await capture()

  await search.fill('zzzz')
  await expect(status).toHaveText(names.empty)
  await expect(dialog.getByText(names.noMatch)).toBeVisible()
  await expect(desert).toBeHidden()
  const empty = await capture()

  await reset.press('Enter')
  await expect(reset).toHaveCount(0)
  await expect(filters).toBeFocused()
  await expect(search).toHaveValue('')
  await expect(size).toHaveText(names.any)
  await expect(status).toHaveText(names.both)
  await expect(island).toBeVisible()
  await expect(desert).toBeVisible()
  await expect(dialog.getByText(names.noMatch)).toHaveCount(0)
  if (selected) {
    await search.scrollIntoViewIfNeeded()
    const bounds = await search.boundingBox()
    assert.ok(bounds && queryPosition)
    await page.mouse.move(
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2,
    )
    await page.mouse.wheel(0, -1800)
    await expect
      .poll(async () =>
        Math.abs((await search.boundingBox())?.y - queryPosition.y),
      )
      .toBeLessThanOrEqual(1)
    await page.mouse.move(0, 0)
    await expect(filters).toBeFocused()
  }
  const restored = await capture()
  assert.deepEqual(pageErrors, [])
  assert.deepEqual([...requests].sort(), ['2', '3', '4', '5', '6', '7', '8'])
  return [
    {
      state: 'closed',
      image: initial,
      checks: ['full-catalogue', 'filters-collapsed', 'reset-absent'],
    },
    {
      state: 'filtered',
      image: filtered,
      checks: ['size-selection', 'single-result', 'menu-closed'],
    },
    {
      state: 'empty',
      image: empty,
      checks: ['search-combines-with-size', 'no-match-announced'],
    },
    {
      state: 'restored',
      image: restored,
      checks: [
        'size-and-search-cleared',
        'reset-and-empty-unmounted',
        'focus-restored',
        'no-page-error',
      ],
    },
  ]
}

await mkdir(output, { recursive: true })
const evidence = []
for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  if (selected && engineName !== 'webkit') continue
  const browser = await launchForCapture(engine)
  try {
    for (const [locale, terms] of Object.entries(languages)) {
      for (const viewport of viewports) {
        const prefix = `${engineName}-${locale}-${viewport.width}`
        if (selected && !remaining.has(prefix)) continue
        const captures = []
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
        for (const [index, result] of actual.entries()) {
          const expectedResult = expected[index]
          assert.equal(result.state, expectedResult.state)
          if (selected && result.state !== 'restored') continue
          const sampleKey = prefix + '-' + result.state
          const comparison = compareStorybookPixels(
            expectedResult.image,
            result.image,
          )
          await writeFile(
            join(output, sampleKey + '-expected.png'),
            expectedResult.image,
          )
          await writeFile(join(output, sampleKey + '-actual.png'), result.image)
          evidence.push({
            entry: 'scenario-filters',
            surface: 'hosted',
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
assert.equal(evidence.length, selected ? 3 : 64)
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
