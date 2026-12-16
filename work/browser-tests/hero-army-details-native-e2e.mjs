import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { silenceTestAudio } from './silent-audio.mjs'

const requireQualityPackage = createRequire(
  new URL('../../tests/quality/package.json', import.meta.url),
)
const { chromium, webkit } = requireQualityPackage('playwright')
const engine = process.env.BROWSER || 'chromium'
assert(
  ['chromium', 'webkit'].includes(engine),
  `Unsupported browser: ${engine}`,
)
const browser = await (engine === 'webkit' ? webkit : chromium).launch()
const language = process.env.UI_LANGUAGE === 'fr' ? 'fr' : 'en'
const portrait = { width: 390, height: 844 }
const landscape = { width: 844, height: 390 }
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8777'
const captures = process.env.UI_CAPTURE_DIR || '/tmp'
const errors = []
// The public CSP allows the deployment domain; localhost is only a native test host.
const page = await browser.newPage({
  viewport: portrait,
  hasTouch: true,
  bypassCSP: true,
})
page.on('pageerror', (error) => errors.push(error.message))
page.setDefaultTimeout(15000)
const wait = (predicate, value) =>
  page.waitForFunction(predicate, value, { timeout: 120000 })

async function enterMap() {
  await silenceTestAudio(page)
  await page.addInitScript((locale) => {
    localStorage.setItem('heroes-goonk.language', locale)
  }, language)
  await page.goto(`${origin}/?mobile=1`)
  await wait(
    () =>
      window.goonkMobileState?.mode === 'menu' &&
      window.goonkSessionRecovery?.phase === 'done',
  )
  const command = (...values) =>
    page.evaluate(
      (args) => Module._vcmiMobileCommand(...args),
      [...values, ...Array(6 - values.length).fill(0)],
    )
  // Use the small showcase in memory; hidden test scenarios are intentionally absent from the public picker.
  await page.evaluate(
    (bytes) =>
      Module.FS.writeFile(
        '/home/web_user/.local/share/vcmi/Maps/001-Goonks.vmap',
        new Uint8Array(bytes),
      ),
    [...readFileSync('maps/000-Goonk.vmap')],
  )
  await command(20, 1)
  await wait(
    () => goonkMobileState.mode === 'lobby' && goonkMobileState.lobbyReady,
  )
  await command(21)
  await wait(() => goonkMobileState.selectedMap?.startsWith('000'))
  await command(22)
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.heroName)
}

async function openHeroArmy() {
  const heroes = page.locator('[data-ui=heroes]')
  if (!(await heroes.isVisible())) {
    await page.locator('.mobile-nav .ui-overflow-trigger').tap()
  }
  await heroes.tap()
  await wait(() => goonkMobileState.mode === 'hero')
  const armyTab = page.locator('[data-hero-tab=army]')
  const sectionSelect = page.locator('.hero-bag-tabs .MuiSelect-select')
  if (await armyTab.isVisible()) {
    await armyTab.tap()
  } else if (await sectionSelect.isVisible()) {
    await sectionSelect.tap()
    await page.locator('.MuiMenuItem-root[data-value=army]').tap()
  } else {
    await page.locator('.mobile-top>[data-ui-hero-tabs]').tap()
    await page.locator('[data-ui-hero-tab=army]').tap()
  }
  await page.locator('.hero-equipment-page[data-inventory=army]').waitFor()
}

const readArmy = () =>
  page.evaluate(() => {
    const state = window.goonkMobileState
    const army = state.armies.find(
      (candidate) => candidate.id === state.heroWindow.id,
    )
    return army.slots.map((unit) => unit && { id: unit.id, count: unit.count })
  })

async function inspectTroop(army, method) {
  const position = army.findIndex(Boolean)
  assert.notEqual(position, -1)
  const slot = page.locator(`[data-army-slot="${position}"]`)
  const selection = slot.locator(
    method === 'details' ? '.hero-army-slot-name' : '.hero-army-slot-art',
  )
  if ((await slot.getAttribute('aria-pressed')) === 'true')
    await selection.tap()
  await selection.tap()
  assert.equal(await slot.getAttribute('aria-pressed'), 'true')
  await selection.tap()
  assert.equal(await slot.getAttribute('aria-pressed'), 'false')
  await selection.tap()
  const details = page.locator('[data-hero-army-details]')
  if (!(await details.isVisible())) {
    await page.locator('.hero-army-dock-tools .ui-overflow-trigger').tap()
  }
  await details.tap()
  await wait(
    (unit) =>
      goonkMobileState.mode === 'creature' &&
      goonkMobileState.creatureUnit?.id === unit.id &&
      goonkMobileState.creatureUnit.count === unit.count &&
      goonkMobileState.previewUnits?.some((entry) => entry.preview?.w),
    army[position],
  )
  const canvas = page.locator('.creature-stage canvas')
  await canvas.waitFor()
  const firstFrame = await canvas.evaluate((surface) => surface.toDataURL())
  await page.waitForFunction(
    (initial) => {
      const surface = document.querySelector('.creature-stage canvas')
      return surface && surface.toDataURL() !== initial
    },
    firstFrame,
    { timeout: 10000 },
  )
  await page.screenshot({
    path: join(captures, `review-native-creature-${engine}-${method}.png`),
  })
  await page
    .locator('[data-presentation-close]:visible, [data-ui-rail-close]:visible')
    .tap()
  await wait(() => goonkMobileState.mode === 'hero')
  await page.locator('.hero-equipment-page[data-inventory=army]').waitFor()
  assert.deepEqual(await readArmy(), army)
}

try {
  await enterMap()
  await openHeroArmy()
  const army = await readArmy()
  await inspectTroop(army, 'details')
  await page.setViewportSize(landscape)
  await inspectTroop(army, 'portrait')
  await page
    .locator('[data-hero-close]:visible, [data-ui-rail-close]:visible')
    .tap()
  await wait(() => goonkMobileState.mode === 'map')
  assert.deepEqual(errors, [])
  console.log(
    `PASS ${engine} ${language} map, hero army, animated troop and return`,
  )
} catch (error) {
  await page.screenshot({
    path: join(captures, `review-native-failure-${engine}.png`),
  })
  throw error
} finally {
  await browser.close()
}
