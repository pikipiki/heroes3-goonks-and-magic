import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { creatureTownFixture } from './creature-town-fixture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

const requireQualityPackage = createRequire(
  new URL('../../tests/quality/package.json', import.meta.url),
)
const { chromium, webkit } = requireQualityPackage('playwright')
const engine = process.env.TEST_BROWSER === 'webkit' ? webkit : chromium
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8996'
const language = process.env.UI_LANGUAGE === 'en' ? 'en' : 'fr'
const portrait = { width: 430, height: 873 }
const landscape = { width: 716, height: 335 }
const scenario = '000 - Creature abilities'
const browser = await engine.launch({ headless: true })
const page = await browser.newPage({ viewport: portrait, hasTouch: true })
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
const wait = (predicate, argument) =>
  page.waitForFunction(predicate, argument, { timeout: 120000 })
const command = (...argumentsList) =>
  page.evaluate(
    (values) => Module._vcmiMobileCommand(...values),
    [...argumentsList, ...Array(6 - argumentsList.length).fill(0)],
  )

async function openTavern() {
  await silenceTestAudio(page)
  await page.addInitScript((language) => {
    localStorage.setItem('heroes-goonk.language', language)
    addEventListener('goonk-state', (event) => {
      window.tavernTestNativeState = event.detail
    })
  }, language)
  await page.goto(`${origin}/?mobile=1`)
  await wait(
    () =>
      window.goonkMobileState?.mode === 'menu' &&
      window.goonkSessionRecovery?.phase === 'done',
  )
  await page.evaluate(
    (bytes) => {
      Module.FS.writeFile(
        '/home/web_user/.local/share/vcmi/Maps/003-Goonks-WoG.vmap',
        Uint8Array.from(bytes),
      )
    },
    [...creatureTownFixture],
  )
  await command(20, 1)
  await wait(
    (name) =>
      goonkMobileState.lobbyReady &&
      goonkMobileState.maps?.some((map) => map.name === name),
    scenario,
  )
  const index = await page.evaluate(
    (name) => goonkMobileState.maps.find((map) => map.name === name).index,
    scenario,
  )
  await page
    .locator('[data-setting=mobile-map-select] .lobby-choice-card')
    .tap()
  await page.locator(`.lobby-picker [data-choice-value="${index}"]`).tap()
  await wait(
    (name) => window.tavernTestNativeState?.selectedMap === name,
    scenario,
  )
  await page.locator('.lobby-footer [data-ui=begin]').tap()
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)
  await command(5, 1)
  await wait(() => goonkMobileState.mode === 'town')
  await command(29, 4)
  const tavern = page.locator('[data-ui=recruit-heroes]')
  if (!(await tavern.isVisible())) {
    await page.locator('.mobile-nav .ui-overflow-trigger').tap()
  }
  await tavern.tap()
  await wait(() => goonkMobileState.dialogKind === 'tavern')
}

async function demonstrateCandidate(index) {
  await page.setViewportSize(portrait)
  await page.locator(`[data-tavern-equipment="${index}"]`).tap()
  await wait(
    () =>
      goonkMobileState.mode === 'hero' &&
      goonkMobileState.heroWindow?.owned === false,
  )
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
  const army = await page.evaluate(() => goonkMobileState.armies[0])
  const position = army.slots.findIndex(Boolean)
  const unit = army.slots[position]
  const slot = page.locator(`[data-army-slot="${position}"]`)

  for (const [size, method] of [
    [portrait, 'button'],
    [landscape, 'art'],
  ]) {
    await page.setViewportSize(size)
    if (method === 'button') {
      await slot.locator('.hero-army-slot-name').tap()
      assert(await page.locator('#hero-army-split').isDisabled())
      await page.locator('.hero-army-dock-tools .ui-overflow-trigger').tap()
      await page.locator('[data-hero-army-details]').tap()
    } else {
      await slot.locator('.hero-army-slot-art').tap()
    }
    await wait(
      (id) =>
        goonkMobileState.mode === 'creature' &&
        goonkMobileState.creatureUnit?.id === id,
      unit.id,
    )
    assert.equal(
      await page.evaluate(() => goonkMobileState.creatureUnit.count),
      unit.count,
    )
    assert.equal(await page.locator('[data-upgrade]').count(), 0)
    await page
      .locator(
        '[data-presentation-close]:visible, [data-ui-rail-close]:visible',
      )
      .tap()
    await wait(() => goonkMobileState.mode === 'hero')
    assert.equal(
      await page.locator('.hero-equipment-page').getAttribute('data-inventory'),
      'army',
    )
    assert.deepEqual(
      await page.evaluate(() =>
        goonkMobileState.armies[0].slots.map(
          (entry) => entry && [entry.id, entry.count],
        ),
      ),
      army.slots.map((entry) => entry && [entry.id, entry.count]),
    )
  }
  await page
    .locator('[data-hero-close]:visible, [data-ui-rail-close]:visible')
    .tap()
  await wait(() => goonkMobileState.dialogKind === 'tavern')
  console.log(
    'PASS candidate army details through action and portrait',
    engine.name(),
    language,
    index,
    unit.name,
  )
}

const tavernState = () =>
  page.evaluate(() => ({
    resources: goonkMobileState.resources,
    candidates: goonkMobileState.tavernHeroes,
  }))

try {
  await openTavern()
  const original = await tavernState()
  await demonstrateCandidate(0)
  await demonstrateCandidate(1)
  assert.deepEqual(await tavernState(), original)
  assert.deepEqual(errors, [])
} catch (error) {
  const state = await page
    .evaluate(() => ({
      isolated: window.crossOriginIsolated,
      mode: window.goonkMobileState?.mode,
      dialog: window.goonkMobileState?.dialogKind,
      recovery: window.goonkSessionRecovery?.phase,
    }))
    .catch(() => null)
  console.error('Candidate army browser state', engine.name(), state, errors)
  throw error
} finally {
  await browser.close()
}
