import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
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
const fixture = `<!doctype html><html class="goonk-mobile"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
  <section id="mobile-app"><div class="mobile-play"></div><footer>
    <button id="cast">Acknowledge spell</button><button id="book">Open spellbook</button>
    <button id="return">Resume battle</button><button id="leave">Leave battle</button>
  </footer></section>
  <script type="module">
    import {createBattleLastSpell} from '/web/ui/battle-last-spell.mjs'
    const root = document.querySelector('#mobile-app')
    const banner = createBattleLastSpell(root)
    const update = (state, options = {}) => {
      root.dataset.mode = state.mode
      banner.update(state, options)
    }
    const battle = {mode:'battle'}
    document.querySelector('#cast').addEventListener('click', () => update({
      ...battle, battleCamera:{kind:'spell',sequence:1,label:'Magic Arrow'},
    }))
    document.querySelector('#book').addEventListener('click', () => update({mode:'spellbook'},{inBattle:true}))
    document.querySelector('#return').addEventListener('click', () => update(battle))
    document.querySelector('#leave').addEventListener('click', () => update({mode:'map'}))
    update(battle)
  </script></html>`
const mime = {
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
}
const digest = (data) => createHash('sha256').update(data).digest('hex')

async function sample(page, source, locale, requireUnmount) {
  const pageErrors = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  await silenceTestAudio(page)
  await page.addInitScript(
    (language) => localStorage.setItem('heroes-goonk.language', language),
    locale,
  )
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/fixture')
      return route.fulfill({ contentType: 'text/html', body: fixture })
    if (!url.pathname.startsWith('/web/')) return route.fulfill({ status: 404 })
    return route.fulfill({
      contentType: mime[extname(url.pathname)],
      path: resolve(source, '.' + url.pathname),
    })
  })
  await page.goto(origin + '/fixture')
  const cast = page.getByRole('button', { name: 'Acknowledge spell' })
  const book = page.getByRole('button', { name: 'Open spellbook' })
  const resume = page.getByRole('button', { name: 'Resume battle' })
  const leave = page.getByRole('button', { name: 'Leave battle' })
  const shown = page.getByRole('status')
  const any = page.getByRole('status', { includeHidden: true })
  const capture = () =>
    shown.screenshot({ animations: 'disabled', caret: 'hide' })
  await expect(shown).toBeHidden()
  await cast.press('Enter')
  await expect(shown).toHaveText(
    locale === 'fr' ? 'Dernier sort : Magic Arrow' : 'Last spell : Magic Arrow',
  )
  const first = await capture()
  for (let cycle = 0; cycle < 3; cycle += 1) {
    await book.press('Enter')
    await expect(shown).toBeHidden()
    if (requireUnmount) await expect(any).toHaveCount(0)
    await expect(book).toBeFocused()
    await resume.press('Enter')
    await expect(shown).toContainText('Magic Arrow')
    await expect(any).toHaveCount(1)
  }
  const reentered = await capture()
  await leave.press('Enter')
  if (requireUnmount) await expect(any).toHaveCount(0)
  await resume.press('Enter')
  await expect(shown).toBeHidden()
  assert.deepEqual(pageErrors, [])
  return { first, reentered }
}

const report = []
for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(engine)
  try {
    for (const locale of ['fr', 'en']) {
      for (const viewport of viewports) {
        const captures = []
        for (const source of [reference, workspace]) {
          const page = await browser.newPage({
            viewport,
            reducedMotion: 'reduce',
          })
          try {
            captures.push(
              await sample(page, source, locale, source === workspace),
            )
          } finally {
            await page.close()
          }
        }
        const [expected, actual] = captures
        for (const state of ['first', 'reentered']) {
          const file = `${engineName}-${locale}-${viewport.width}-${state}`
          await writeFile(join(output, file + '-expected.png'), expected[state])
          await writeFile(join(output, file + '-actual.png'), actual[state])
          report.push({
            engineName,
            locale,
            viewport,
            state,
            cycles: 3,
            detachedInSpellbook: true,
            changedPixels: compareStorybookPixels(
              expected[state],
              actual[state],
            ).changedPixels,
            referenceSHA256: digest(expected[state]),
            candidateSHA256: digest(actual[state]),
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
  JSON.stringify(report, null, 2) + '\n',
)
assert.equal(report.length, 32)
assert.ok(report.every(({ changedPixels }) => changedPixels === 0))
