import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { extname, join, resolve } from 'node:path'
import { chromium, expect, webkit } from '../../tests/quality/node_modules/playwright/test.mjs'
import { launchForCapture } from './stable-capture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mjs'

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const viewports = [
  { width: 320, height: 568 }, { width: 716, height: 279 },
  { width: 820, height: 1180 }, { width: 1180, height: 820 },
]
const languages = {
  fr: {
    title: 'Carte d’aventure', search: 'Rechercher', filters: 'Filtres', size: 'Taille',
    reset: 'Réinitialiser', any: 'Indifférent', both: '2 cartes', one: '1 carte', empty: '0 cartes',
    noMatch: 'Aucune carte ne correspond à ces filtres.', island: 'Île Étoilée', desert: 'Grand Désert',
  },
  en: {
    title: 'Adventure map', search: 'Search', filters: 'Filters', size: 'Size',
    reset: 'Reset', any: 'Any', both: '2 maps', one: '1 map', empty: '0 maps',
    noMatch: 'No maps match your filters.', island: 'Star Island', desert: 'Great Desert',
  },
}

function fixture(locale, names) {
  return `<!doctype html><html class="goonk-mobile" lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
    <link rel="stylesheet" href="/web/lobby-choices.css"><link rel="stylesheet" href="/web/material-select.css">
    <main id="mobile-app"><dialog class="lobby-picker" data-kind="map" aria-labelledby="picker-title">
      <header><h2 id="picker-title">${names.title}</h2></header>
      <section class="lobby-picker-content">
        <label class="lobby-picker-search">${names.search}<input type="search"></label>
        <div class="lobby-picker-grid">
          <article aria-label="${names.island}"><span class="lobby-choice-name">${names.island}</span></article>
          <article aria-label="${names.desert}"><span class="lobby-choice-name">${names.desert}</span></article>
        </div>
      </section>
    </dialog></main>
    <script type="module">
      import { setLanguage } from '/web/i18n.mjs'
      import { mountScenarioFilters } from '/web/scenario-filters.mjs'
      setLanguage(${JSON.stringify(locale)})
      const dialog = document.querySelector('dialog')
      const [island, desert] = dialog.querySelectorAll('article')
      const filters = mountScenarioFilters(dialog)
      filters.update([
        { row: island, map: { width: 36, height: 36, players: 2, humanCounts: [1, 2], castleChoices: 1 } },
        { row: desert, map: { width: 144, height: 144, players: 4, humanCounts: [1, 2], castleChoices: 0 } },
      ], { french: ${locale === 'fr'} })
      dialog.showModal()
    </script>`
}

const hash = data => createHash('sha256').update(data).digest('hex')
const mime = { '.mjs': 'text/javascript', '.css': 'text/css' }

async function sample(page, source, locale, names) {
  const pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.message))
  await silenceTestAudio(page)
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/fixture') {
      return route.fulfill({ contentType: 'text/html', body: fixture(locale, names) })
    }
    if (!url.pathname.startsWith('/web/')) return route.fulfill({ status: 404 })
    try {
      return await route.fulfill({ contentType: mime[extname(url.pathname)], path: resolve(source, '.' + url.pathname) })
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      return route.fulfill({ status: 404 })
    }
  })
  await page.goto(origin + '/fixture')
  assert.deepEqual(pageErrors, [])
  const dialog = page.getByRole('dialog', { name: names.title })
  const filters = dialog.getByRole('button', { name: new RegExp(`^${names.filters}`) })
  const status = dialog.getByRole('status')
  const search = dialog.getByRole('searchbox', { name: names.search })
  const size = dialog.getByRole('combobox', { name: names.size })
  const reset = dialog.getByRole('button', { name: names.reset, includeHidden: true })
  const desert = dialog.getByRole('article', { name: names.desert })
  const island = dialog.getByRole('article', { name: names.island })
  const capture = () => page.screenshot({ animations: 'disabled', caret: 'hide' })

  await expect(status).toHaveText(names.both)
  await expect(filters).toHaveAttribute('aria-expanded', 'false')
  await expect(reset).toHaveCount(0)
  const initial = await capture()

  await filters.press('Enter')
  await expect(size).toBeVisible()
  await size.press('ArrowDown')
  const options = page.getByRole('listbox')
  await expect(options).toBeVisible()
  await expect(options.getByRole('option', { name: 'XL', exact: true })).toBeVisible()
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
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
  const restored = await capture()
  assert.deepEqual(pageErrors, [])
  return [
    { state: 'closed', image: initial, checks: ['full-catalogue', 'filters-collapsed', 'reset-absent'] },
    { state: 'filtered', image: filtered, checks: ['size-selection', 'single-result', 'menu-closed'] },
    { state: 'empty', image: empty, checks: ['search-combines-with-size', 'no-match-announced'] },
    { state: 'restored', image: restored, checks: ['size-and-search-cleared', 'reset-and-empty-unmounted', 'focus-restored', 'no-page-error'] },
  ]
}

await mkdir(output, { recursive: true })
const evidence = []
for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(engine)
  try {
    for (const [locale, terms] of Object.entries(languages)) {
      for (const viewport of viewports) {
        const captures = []
        for (const source of [reference, workspace]) {
          const page = await browser.newPage({ viewport, reducedMotion: 'reduce', hasTouch: true })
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
          const prefix = `${engineName}-${locale}-${viewport.width}-${result.state}`
          const comparison = compareStorybookPixels(expectedResult.image, result.image)
          await writeFile(join(output, prefix + '-expected.png'), expectedResult.image)
          await writeFile(join(output, prefix + '-actual.png'), result.image)
          evidence.push({
            engineName, locale, viewport, state: result.state, checks: result.checks,
            changedPixels: comparison.changedPixels,
            referenceSHA256: hash(expectedResult.image), candidateSHA256: hash(result.image),
          })
        }
      }
    }
  } finally {
    await browser.close()
  }
}
await writeFile(join(output, 'comparison.json'), JSON.stringify(evidence, null, 2) + '\n')
assert.equal(evidence.length, 64)
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
